import unittest
from verify_fulfillment import Checks, grid, destination_matches, bag_details, verify_pages, receipt_matches

class VerificationTest(unittest.TestCase):
    def test_swapped_duplicate_missing_and_wrong_destinations(self):
        for a,b in [
            (['one','two'],['one','one']), (['one','two'],['one']),
            ([('A',1),('B',2)],[('B',1),('A',2)]),
            (['img1','img2'],['img2','img1']),
            (['A','A'],['A']), (['A'],['A','A']),
        ]:
            check=Checks()
            check.same('item',a,b)
            self.assertEqual(check.failures['item'],1)
    def test_wrapped_rows_and_blank_cell(self):
        page=[(75,30,10,'Child Name'),(75,50,10,'A'),(75,61,10,'B'),(120,50,10,'1'),(75,80,10,'C')]
        self.assertEqual(list(grid(page,[40,68,90], 'Child Name',[75,120])),[['AB','1'],['C','']])
    def test_stop_is_exact_and_trailing_unit_is_significant(self):
        self.assertTrue(destination_matches('Route 02 · Stop 1a',(2,'1a')))
        self.assertFalse(destination_matches('Route 2 – Stop 10',(2,'1')))
        self.assertFalse(destination_matches('Route 2 – Stop 1b',(2,'1')))
    def test_incomplete_bag_needs_explicit_cross_reference(self):
        kids=['A 3 Books','B 4 Cars']
        self.assertFalse(bag_details('Family Name Doe A 3 Books','Doe',kids))
        self.assertTrue(bag_details('Family Name Doe See family letter for all children','Doe',kids))
        self.assertTrue(bag_details('Family Name Doe A 3 Books B 4 Cars','Doe',kids))

    def test_loss_duplicate_and_interleaved_pages(self):
        good=[('01',1,2),('01',2,2),('02',1,1)]
        self.assertTrue(verify_pages(good))
        self.assertFalse(verify_pages(good[1:]))
        self.assertFalse(verify_pages(good+good[:1]))
        self.assertFalse(verify_pages([good[0],good[2],good[1]]))

    def test_archived_receipt_detects_a_changed_or_added_packet(self):
        from tempfile import TemporaryDirectory
        from pathlib import Path
        import hashlib
        import pymupdf as pdf
        with TemporaryDirectory() as tmp:
            root=Path(tmp)
            path=root/'test.pdf'
            with pdf.open() as document:
                document.new_page()
                document.save(path)
            receipt=[{'File':'test.pdf','Pages':'1','SHA256':hashlib.sha256(path.read_bytes()).hexdigest()}]
            self.assertTrue(receipt_matches(root,receipt))
            self.assertFalse(receipt_matches(root,receipt*2))
            self.assertFalse(receipt_matches(root,[dict(receipt[0],Pages='2')]))
            other=root/'extra.pdf'
            other.write_bytes(path.read_bytes())
            self.assertFalse(receipt_matches(root,receipt))
            other.unlink()
            path.write_bytes(path.read_bytes()+b'changed')
            self.assertFalse(receipt_matches(root,receipt))
            path.unlink()
            self.assertFalse(receipt_matches(root,receipt))

    def test_no_heading_no_rows(self):
        self.assertEqual(list(grid([(75,30,10,'A')],[40],'KIDS',[75])),[])


class ProductionCheckInTest(unittest.TestCase):
    def test_independent_order_and_duplicate_detection(self):
        from verify_fulfillment import checkin_rows
        cells = [(x,200,10,t) for x,t in zip([75,145,197,347],['#004','3','Route 4 – Stop 2b','Toy Tag'])]
        self.assertEqual(checkin_rows(cells),[('004',3,'route4stop2b','Toy Tag')])
        self.assertEqual(len(checkin_rows(cells+[(x,y+25,z,t) for x,y,z,t in cells])),2)


class SplitPacketsTest(unittest.TestCase):
    def test_mixed_and_missing_label_pages_are_rejected(self):
        from verify_fulfillment import correct_stock
        self.assertTrue(correct_stock(['Avery 5163','Avery 5163'],True))
        self.assertFalse(correct_stock(['Route sheet','Avery 5163'],True))
        self.assertFalse(correct_stock(['Route sheet','Avery 5163'],False))
        self.assertFalse(correct_stock([],True))
        self.assertTrue(correct_stock(['Route sheet','Letters'],False))

if __name__=='__main__':
    unittest.main()

class ControlRunTests(unittest.TestCase):
    def test_badge_must_be_below_id_in_its_own_cell_with_the_exact_stop(self):
        from verify_fulfillment import sticker_cells
        cells = [(115,120,82,'017'),(95,161,16,'Route 1 – Stop 2b'),(269,161,16,'2'),
                 (420,120,82,'109'),(396,161,16,'Route 1 – Stop 2a'),(570,161,16,'1')]
        self.assertEqual(sticker_cells(cells,[(274,156),(575,156)]),
                         [('017','route1stop2b','2',True),('109','route1stop2a','1',True)])
        self.assertFalse(sticker_cells(cells,[(575,156)])[0][-1])
        self.assertFalse(sticker_cells(cells,[(250,156)])[0][-1])
        self.assertEqual(sticker_cells([cells[0],(94,100,16,'Route 1 – Stop 2a')],[])[0][1],'')
