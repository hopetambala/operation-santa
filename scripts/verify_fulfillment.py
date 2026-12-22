"""Offline acceptance test for single-sided 2026 packets, 55 standard and 5 short.
Requires PyMuPDF. --run holds the original four or new five print folders and private work snapshots
(import, reviewed, draft and routes JSON). No app imports or network access.
Only output a committee register after all comparisons succeed.
Use --check-receipt instead of --csv after deleting the temporary snapshots.
It checks file identity relative to the saved receipt, without reopening family data.
"""
import argparse
import csv
import hashlib
import json
import os
import re
import unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import pymupdf as pdf


def norm(value):
    return ''.join(c for c in unicodedata.normalize('NFC', value).casefold()
                   if c.isalnum() or c == '+')


def digest(data):
    return hashlib.sha256(data).hexdigest()


class Checks:
    def __init__(self):
        self.failures = Counter()
        self.tests = Counter()

    def same(self, label, actual, expected):
        self.tests[label] += 1
        if actual != expected:
            self.failures[label] += 1


def grid(page, lines, heading, columns):
    start = next((y for x,y,_,t in page if t == heading and abs(x-columns[0]) < .3), None)
    if start is None:
        return
    for end in sorted(lines):
        if end <= start:
            continue
        cells = [''.join(t for x,y,_,t in page if start < y <= end and abs(x-col) < .05)
                 for col in columns]
        if any(cells):
            yield cells
        start = end


def read_page(page):
    parts = page.get_text('dict', flags=pdf.TEXT_PRESERVE_IMAGES)['blocks']
    text = [(round(s['origin'][0],1),round(s['origin'][1],1),round(s['size'],1),s['text'].strip())
            for b in parts for line in b.get('lines',[]) for s in line['spans'] if s['text'].strip()]
    lines = [r['rect'].y0 for r in page.get_drawings()
             if r['rect'].width > 400 and r['rect'].height < 1]
    images = [digest(b['image']) for b in parts if b['type'] == 1]
    return text, lines, images


def title(destination):
    number, stop = destination
    return f'Route {number} Stop {stop}' if number else 'Pickup'


def destination_matches(header,destination):
    route,stop = destination
    if not route:
        return header.split()[0] == 'Pickup'
    return re.sub('^route0','route',norm(header)) == norm(title((route,stop)))


def bag_details(text,family,children):
    body = norm(text.split('Address:')[0])
    start = norm('Family Name '+family)
    return body in (start+norm(' '.join(children)),start+'seefamilyletterforallchildren')


def verify_pages(sequence):
    counts = Counter(k for k,_,_ in sequence)
    return sequence == [(k,i,n) for k,n in counts.items() for i in range(1,n+1)]


def receipt_matches(root,rows):
    files = {str(p.relative_to(root)):p for p in root.rglob('*')
             if p.suffix.lower()=='.pdf' and 'work' not in p.relative_to(root).parts}
    if not files or Counter(files.keys()) != Counter(row['File'] for row in rows):
        return False
    for row in rows:
        path = files[row['File']]
        if path.is_symlink() or digest(path.read_bytes())!=row['SHA256']:
            return False
        with pdf.open(path) as book:
            if str(len(book))!=row['Pages']:
                return False
    return True


def checkin_rows(text):
    result = []
    for x,y,_,entry in text:
        if x == 75 and entry.startswith('#'):
            fields = {a:t for a,b,_,t in text if y == b}
            result.append((entry[1:], int(fields[145]), norm(fields[197]), fields[347]))
    return result


def sticker_cells(text,circles):
    """Read each Avery 5163 cell independently of the app and its PDF.js parser."""
    cells = []
    for x,y,z,entry in text:
        if z<=18:
            continue
        left = 11.2 if x<310 else 312.7
        bottom = 180+144*int((y-36)//144)
        below = [(a,b,t) for a,b,_,t in text if left<=a<left+288 and y<b<bottom]
        badge = [(a,b,t) for a,b,t in below if a>left+240]
        circled = any(abs(a+5-cx)<3 and abs(b-5-cy)<3 for a,b,_ in badge for cx,cy in circles)
        cells.append((entry,norm(''.join(t for a,b,t in below if a<=left+240)),
                      ''.join(t for a,b,t in badge),circled))
    return cells


def correct_stock(headers, labels):
    return bool(headers) and all(('Avery 5163' in line) == labels for line in headers)


def inspect(source, root):
    audit = Checks()
    same = audit.same
    def load(key):
        return json.loads((root/'work'/(key+'.json')).read_text())

    with source.open(encoding='utf-8-sig',newline='') as stream:
        data = list(csv.DictReader(stream))
    paper = 'Entry ID (No Prefix)'
    rows = {r[paper]:r for r in data}
    key = {r['Entry ID']:r[paper] for r in data}
    same('unique permanent and paper IDs',(len(data),len(key),len(rows)),(684,684,684))
    snapshots = []
    for name in ['import','reviewed','draft']:
        state = load(name)
        same(name+' identities',Counter(f['id'] for f in state['families']),Counter(key.keys()))
        snapshots.append({key[f['id']]:f for f in state['families']})
    raw_snapshot = None
    if 'No Toys' in data[0]:
        raw_snapshot = {key[f['id']]:f for f in load('raw-import')['families']}
        same('before review',set(raw_snapshot),set(rows))
        snapshots.append(raw_snapshot)
    old_ids = {k for r in load('reviewed')['routes'] for k in r['ids']}
    routes = load('routes')
    same('fleet',Counter(r['short'] for r in routes),Counter({False:55,True:5}))
    same('route numbers',len(set(r['number'] for r in routes)),60)
    assigned = {}
    for route in routes:
        number = route['number']
        plan = next(r for r in state['routes'] if r['number']==number)
        same('route sequence',plan['ids'],[i for i,_ in route['stops']])
        same('route kind',bool(plan.get('short')),route['short'])
        same('nonempty',bool(plan['ids']),True)
        for fid,stop in route['stops']:
            k = key[fid]
            same('routed once',k in assigned,False)
            assigned[k] = (number,stop)

    destinations = defaultdict(set)
    split = (root/'Pickup Packets/Packing').is_dir()
    control = (root/'Master Packing Control List.pdf').is_file()
    production = (root/'Special Packing Packets').is_dir() or 'No Toys' in data[0]
    days = {1:set(),2:set(),3:set()}
    handling = {}
    status = {}
    pickup, excluded, eligible = set(),set(),set()
    gifts, packing, images, letters, docs = (defaultdict(list) for _ in range(5))
    bag_children = defaultdict(list)
    buildings = defaultdict(list)
    inventory = Counter()
    needs = set()
    slots = {int(m[1]) for col in data[0] if (m:=re.match(r'Child #(\d+):',col))}
    child_rows, family_rows = [],[]
    for k,row in rows.items():
        away = row['Pick-Up Event?'].startswith(('We are not able','No podemos recibir'))
        hold = bool(row['Flags'] or row['Status']=='Issue, Investigating')
        priority = int(row['Priority Level'][-1])
        flags = [name for name in ('Toy Tag','Special Purchase','No Toys') if row.get(name)]
        same('exclusive handling',len(flags)<=1,True)
        handling[k] = flags[0] if flags else 'Standard'
        if hold:
            status[k] = 'Hold'
            if away:
                excluded.add(k)
        else:
            if away:
                pickup.add(k)
                assigned[k] = (0,'')
            else:
                eligible.add(k)
                street = ' '.join(row[x] for x in ('House Number','Ordinal','Street Name','Suffix')).strip()
                short = dict(avenue='ave',street='st',boulevard='blvd',drive='dr',road='rd',
                             place='pl',court='ct',lane='ln')
                tokens = re.findall(r'[a-z0-9]+',street.lower())
                address = (''.join(short.get(t,t) for t in tokens),norm(row['City & State'].split(',')[0]),row['Zip Code'][:5])
                same('source street present',bool(address[0]),True)
                if address[0]:
                    buildings[address].append(k)
                    destinations[address].add(assigned.get(k,(-1,''))[0])
            status[k] = flags[0] if flags else 'Day 1' if away else 'Day 2'
            if production or not flags:
                days[1 if away else 3 if flags else 2].add(k)
        number,stop = assigned.get(k,('',''))
        location = ('Hold' if hold else title((number,stop)))
        stage = 'Hold' if hold else 'Day 1 pickup' if away else 'Day 2 special' if flags else 'Day 2 standard'
        children = [i for i in sorted(slots) if any(v.strip() for col,v in row.items()
                    if col.startswith(f'Child #{i}: '))]
        same('declared',len(children),int(row['Number of Children (#)']))
        for snapshot in snapshots:
            f = snapshot[k]
            same('mode',f['mode'],'pickup' if away else 'home')
            same('child IDs',[c['id'] for c in f['children']],[row['Entry ID']+'-'+str(i) for i in children])
        for index,i in enumerate(children):
            prefix = f'Child #{i}: '
            def raw(col):
                v = row.get(prefix+col,'').strip()
                return '' if v.casefold() in ('n/a','null','none','out of area') else v
            name,age,gender,first,second = [raw(x) for x in ('Name','Age','Gender','First Choice','Second Choice')]
            fields = [name,age,gender,first,second]
            bag_children[k].append(' '.join([name.split()[0] if name else '',age,first]))
            gifts[k].append(list(map(norm,fields)))
            reviewed = snapshots[1][k]['children'][index]
            translation = raw('Letter to Santa (Spanish to English translation)')
            for snapshot in snapshots:
                c = snapshot[k]['children'][index]
                same('source child fields',[norm(c[x]) for x in ('name','age','gender','first','second','translation')],
                     list(map(norm,fields+[translation])))
                same('typed source',norm(c['letter'].split('[from uploaded document]')[0]),norm(raw('Letter to Santa')))
                same('upload count',len(c['files']),raw('Upload Letter to Santa').count('https://'))
                if snapshot is raw_snapshot:
                    same('upload filenames',[a['name'] for a in c['files']],[a['name'] for a in reviewed['files']])
                else:
                    same('reviewed content', [c[x] for x in ('state','clean','letter','files')],
                         [reviewed[x] for x in ('state','clean','letter','files')])
            body = reviewed['clean'] if reviewed['state']=='approved' else reviewed['letter']
            letters[k].extend([name, body, translation])
            docs[k].extend(body.split('[from uploaded document]')[1:])
            for a in reviewed['files']:
                same('converted',a['state'],'converted')
                for h in a['renders']:
                    same('source page hash',digest((root/'work'/h).read_bytes()),h)
                    images[k].append(h)
            note = {'Hold':'Resolve Airtable hold before dispatch','Toy Tag':'Confirm donor gifts',
                    'Special Purchase':'Confirm committee purchase'}.get(status[k],'')
            if production and not hold and flags:
                note = 'Confirm '+handling[k]+' with lead'
                special = control and handling[k]=='Special Purchase'
                fields = [first or 'Ask lead',second or 'Ask lead'] if special else [handling[k]]
                packing[k].append(list(map(norm,[name.split()[0] if name else 'Child '+str(index+1),
                    'Infant' if age.startswith('Infant') else age,*fields])))
            if status[k].startswith('Day'):
                two = away or priority == 1
                choices = [first,second] if two else [first]
                if not all(choices):
                    needs.add((k,i))
                    note = 'Ask lead'
                age_text = 'Infant' if age.startswith('Infant') else age
                expected = [name.split()[0] if name else 'Child '+str(index+1),age_text]+[x or 'Ask lead' for x in choices]
                packing[k].append(list(map(norm,expected)))
                years = 0 if age_text=='Infant' else int(age.rstrip('+'))
                band = sum(years>=n for n in (3,6,9,13))
                for pos,choice in enumerate((first,second)):
                    if choice or not pos or two:
                        inventory[pos,norm(choice or 'Ask lead'),band] += 1
            child_rows.append([k,i,location,status[k],priority,note,stage])
        family_rows.append([k,len(children),location,status[k],priority,row['Status'] if hold else '',stage])
    same('coverage',Counter(assigned.keys()),Counter(eligible|pickup))
    restored = eligible-{key[fid] for fid in old_ids}
    same('original coverage retained', {key[fid] for fid in old_ids} - eligible,set())
    same('restored from prior draft',(len(restored),sum(len(gifts[k]) for k in restored)),(86,234))
    same('building count',len(buildings),sum(r['places'] for r in routes))
    largest = set(max(buildings.values(),key=len))
    big_route = next(r for r in routes if r['number']==assigned[next(iter(largest))][0])
    same('dedicated building',(len(largest),largest<=restored,len(big_route['stops']),big_route['short'],
         {rows[k]['Priority Level'] for k in largest}),(12,True,12,False,{'Priority 1'}))
    same('split buildings',sum(len(v)>1 for v in destinations.values()),0)
    same('source totals',(len(eligible),len(pickup),len(child_rows),len(needs)),(631,42,1857,15))
    if production:
        same('stages',[(len(days[i]),sum(len(gifts[k]) for k in days[i])) for i in (1,3,2)],[(42,99),(25,87),(606,1639)])
        same('No Toys designations',sum(1 for k in rows if status[k]=='No Toys'),2)
    else:
        same('gift totals',Counter(status.values()),Counter({'Day 1':41,'Day 2':608,'Toy Tag':8,'Special Purchase':16,'Hold':11}))
    manifest = {}
    def pages(path):
        file = root/(path+'.pdf')
        with pdf.open(file) as book:
            manifest[str(file.relative_to(root))] = [len(book),digest(file.read_bytes())]
            stock = []
            for p in book:
                page = read_page(p)
                if control and 'Entry ID Stickers' in path:
                    circles = [(r.x0+14,r.y0+14) for d in p.get_drawings() for r in [d['rect']]
                               if abs(r.width-28)<.1 and abs(r.height-28)<.1 and
                               sum(item[0]=='c' for item in d['items'])==4]
                    standard = path.startswith('Standard')
                    cells = sticker_cells(page[0],circles)
                    same('badge count',len(circles),len(cells) if standard else 0)
                    for k,destination,level,circled in cells:
                        same('sticker destination',destination,norm(title(assigned[k])) if assigned[k][0] else '')
                        same('priority inside circle',(level,circled),(rows[k]['Priority Level'][-1] if standard else '',standard))
                stock.append(' '.join(t for _,y,_,t in page[0] if y<=35))
                yield page
            if split and 'Distribution Guide' not in path:
                same('stock and role',correct_stock(stock,'Avery' in path),True)

    def check_rows(label,actual,expected):
        same(label+' rows',len(actual),len(expected))
        for row,ref in zip(actual,expected):
            same(label+' width',len(row),len(ref))
            for i,(v,w) in enumerate(zip(row,ref)):
                same(label+' field '+str(i),norm(v),w)

    def split_labels(path,expected):
        seen = []
        for text,_,_ in pages(path):
            route_numbers = set()
            for x,y,_,t in text:
                if t.startswith('Entry ID:'):
                    k = t.split()[-1]
                    seen.append(k)
                    route_numbers.add(assigned[k][0])
                    header = next(v for a,b,_,v in text if a==x and b==y-20)
                    same('bag destination',destination_matches(header,assigned[k]),True)
                    body = ' '.join(v for a,b,_,v in text if a==x and y<b<y+100)
                    same('bag children or explicit reference',bag_details(body,rows[k]['Family Name'],bag_children[k]),True)
            same('one route per sheet',len(route_numbers),1)
        same('bag roster',Counter(seen),Counter(expected))
        return seen

    def check_letters(path,expected,route=None):
        found, sheet, labels, held = [],[],[],[]
        tables, bodies, attachments = defaultdict(list),defaultdict(list),defaultdict(list)
        current = None
        def family_pages():
            if split and route==0:
                for text,lines,imgs in pages('Pickup Packets/Event/Pickup Event Check-in and Signatures'):
                    same('signatures only',any(y==93 and z==20 for _,y,z,_ in text),False)
                    yield text,lines,imgs
            for text,lines,imgs in pages(path):
                if split:
                    same('no labels or signatures in letters',any('Bag labels ·' in t or t=='SIGNATURE' for *_,t in text),False)
                yield text,lines,imgs
        for page,(text,lines,imgs) in enumerate(family_pages()):
            if route and page==0:
                summary = ' '.join(t for *_,t in text)
                counts = re.search(r'(\d+) stops \((\d+) families\) · (\d+) children',summary)
                same('cover counts',tuple(map(int,counts.groups())) if counts else None,
                     (len({re.match(r'\d+',assigned[k][1])[0] for k in expected}),len(expected),sum(len(gifts[k]) for k in expected)))
                same('cover number',f'Route {route:02}' in summary,True)
            if any('Bag labels ·' in t for *_,t in text):
                current = None
                for x,y,z,t in text:
                    if t.startswith('Entry ID:'):
                        k = t.split()[-1]
                        labels.append(k)
                        head = next(v for a,b,_,v in text if a==x and b==y-20)
                        same('bag destination',destination_matches(head,assigned[k]),True)
                        label = ' '.join(v for a,b,_,v in text if a==x and y<b<y+100)
                        same('bag children or explicit reference',bag_details(label,rows[k]['Family Name'],bag_children[k]),True)
                continue
            if control and route:
                same('removed flags',any(t=='FLAGS' or 'ES = Spanish' in t for *_,t in text),False)
                for entry,name in grid(text,lines,'ENTRY ID',[147,195]):
                    same('route family column',norm(name),norm(rows[entry.lstrip('#')]['Family Name']))
            for stop,family,n in grid(text,lines,'#',[75,147,489 if control else 453]):
                k = family.split('#')[-1]
                sheet.append(k)
                same('route sheet',(route,stop,n),(*assigned[k],str(len(gifts[k]))))
            for entry,n in grid([v for v in text if v[3]!='ENTRY' or v[1]<200],lines,'ENTRY',[75,319]):
                k = entry.lstrip('#')
                if n:
                    sheet.append(k)
                    same('check-in children',n,str(len(gifts[k])))
                else:
                    if entry.startswith('#'):
                        held.append(k)
            head = next((t for x,y,z,t in text if y==93 and z==20),None)
            if head:
                current = next(t.split('#')[-1] for x,y,z,t in text if y==91 and '#' in t)
                found.append(current)
                same('letter destination',destination_matches(head,assigned[current]),True)
            if current:
                tables[current].extend(grid(text,lines,'Child Name',[75,179.2,250.1,336.9,449.4]))
                bodies[current].extend(t for _,y,z,t in text if 75<y<750)
                attachments[current].extend(imgs)
        same('letter roster',Counter(found),Counter(expected))
        if route is not None:
            same('sheet roster',Counter(sheet),Counter(expected))
            if not split:
                same('bag roster',Counter(labels),Counter(expected))
            if route:
                same('route order',sheet,expected)
            else:
                same('excluded pickup',Counter(held),Counter(excluded))
        for k in expected:
            check_rows('letter',tables[k],gifts[k])
            body = norm(' '.join(bodies[k]).partition('Letters:')[2])
            for chunk in letters[k]:
                target = norm(chunk)
                if target:
                    a,sep,body = body.partition(target)
                    same('letter text',bool(sep),True)
            same('letter images',attachments[k],images[k])

    if split:
        guide = list(pages('Committee/00 Print and Distribution Guide'))
        same('guide pages',len(guide),1)
        lines = [v for *_,v in guide[0][0]]
        same('guide master included','Master Packing Control List' in lines,control)
        if control:
            same('guide Jaycee lead',lines.count('Jaycee lead'),1)
        for marker,n in [('Digital',3),('Avery 5163',5),('Printed',1),('Delivered',1),('Packing Control List',3),('Team packets (60 PDFs)',1)]:
            same('guide '+marker,lines.count(marker),n)
        split_labels('Pickup Packets/Event/Pickup Bag Labels – Avery 5163',pickup)
        ordered = [key[i] for r in sorted(routes,key=lambda r:r['number']) for i,_ in r['stops']]
        same('route label sequence',split_labels('Santa Routing Packets/Bag Labels/Delivery Bag Labels – Avery 5163',ordered),ordered)
    for route in routes:
        number = route['number']
        check_letters(('Santa Routing Packets/Team Packets' if split else 'Santa Routing Packets' if production else 'Santa teams')+f'/Route {number:02}',[key[i] for i,_ in route['stops']],number)
    check_letters('Pickup Packets/Event/Pickup Santa Letters' if split else 'Pickup Packets/Pickup event packet' if production else 'Pickup/Pickup packet',pickup,0)
    if production:
        report = [t for text,_,_ in pages('Committee/Coverage report') for *_,t in text]
        same('coverage totals','684 families · 1857 children' in report,True)
        holds,choices = [],[]
        for text,_,_ in pages('Committee/Exceptions and holds'):
            for x,y,_,t in text:
                if x!=75 or not t.startswith('#'):
                    continue
                count = int(next(v for a,b,_,v in text if a==147 and b==y))
                is_choice = any(a==212 and b==y for a,b,_,v in text)
                (choices if is_choice else holds).append((t[1:],count))
        if split:
            same('private missing choice follow-up',Counter(choices),Counter(needs))
        same('hold identities and children',Counter(holds),Counter((k,len(gifts[k])) for k in rows if status[k]=='Hold'))

    controls = []
    for day in ((1,3,2) if production else (1,2)):
        expected = days[day]
        group = {1:'Pickup',2:'Standard Packing',3:'Special Packing'}[day]
        folder = group+' Packets/'
        if split and day==1:
            folder += 'Packing/'
        prefix = group if production else f'Day {day}'
        check_letters(('Committee/Private Letters/' if split else 'Committee/')+prefix+' private letters',expected)
        if production:
            actual_checkin = [r for text,_,_ in pages(folder+('Packing Control List' if split else 'Check-in list')) for r in checkin_rows(text)]
            controls.extend((r,group.split()[0]) for r in actual_checkin)
            same('check-in roster and handling',actual_checkin,
                 [(k,len(gifts[k]),norm(title(assigned[k])),handling[k]) for k in sorted(expected,key=int)])
        qa = []
        footer_sequence = []
        for page,(text,lines,_) in enumerate(pages(f'Committee/QA/{prefix} QA' if split else f'Committee/{prefix} QA' if production else f'Committee/QA/Day {day} QA')):
            if not page:
                same('QA checklist',[t for x,y,z,t in text if z in (16,26)],
                     ['QA Team Checklist','Toy Selection','Toy Packaging','Once everything is good to go…'])
                continue
            same('QA headings',[t for x,y,z,t in text if y==150],
                 ['ENTRY ID','FAMILY NAME','ROUTE #','STOP #','INITIALS'])
            batch = list(grid(text,lines,'ENTRY ID',[70,144]))
            same('QA page size',0<len(batch)<=20,True)
            start = len(qa)+1
            same('QA page range',[t for x,y,z,t in text if x==60 and y==122],
                 [f'Families {start}–{start+len(batch)-1} of {len(expected)}'])
            for entry,name in batch:
                same('QA name',norm(name),norm(rows[entry.lstrip('#')]['Family Name']))
            for x,y,z,t in text:
                if x==70 and z==12 and t.startswith('#'):
                    k = t[1:]
                    qa.append(k)
                    number,stop = assigned[k]
                    same('QA destination',[v for a,b,_,v in text if 300<a<460 and b==y],
                         [str(number or 'Pickup'),stop or '—'])
        same('QA master',qa,sorted(expected,key=int))

        found,stickers,qa_steps = [],[],[]
        tables,attachments,content = defaultdict(list),defaultdict(list),defaultdict(list)
        def volunteer_pages():
            if not production:
                yield from pages(f'Sorting volunteers/Day {day} wish lists')
                return
            paths = {'Special purchases':'Special Purchase','Toy tags':'Toy Tag','No toys':'No Toys'} if day==3 else {'Packing packets':None}
            if split and day==2:
                paths = {f'Priority {i}':None for i in (1,2,3)}
            for file,reason in paths.items():
                for text,lines,imgs in pages(folder+file):
                    entry = next(t for x,y,_,t in text if x==173 and y==147)
                    if split:
                        same('no extra sign-off',any('QA initials' in t for *_,t in text),False)
                        if day==2:
                            same('priority file',rows[entry]['Priority Level'],file)
                    if reason:
                        same('pull file',handling[entry],reason)
                    yield text,lines,imgs
            yield from pages(folder+('Entry ID Stickers – Avery 5163' if split else 'Stickers'))
        for text,lines,imgs in volunteer_pages():
            k = next((t for x,y,z,t in text if x==173 and y==147),None)
            if not k:
                stickers.extend(t for x,y,z,t in text if z>18)
                continue
            same('wish page roster',k in expected,True)
            same('all stickers last',bool(stickers),False)
            footer = next((t for x,y,z,t in text if x>400 and y==762),'')
            match = re.fullmatch(r'Entry ID: (\d+) · Page (\d+) of (\d+)',footer)
            same('page footer',match[1] if match else None,k)
            if match:
                footer_sequence.append((k,int(match[2]),int(match[3])))
            same('private contact fields',any(re.search(r'Family Name:|Phone Number:|Jaycee Notes|Gate Code or Other Notes|https?://|\S+@\S+\.\S+',t,re.I) for _,_,_,t in text),False)
            head = next(t for x,y,z,t in text if y==72 and x>300)
            same('wish destination',[norm(t) for x,y,z,t in text if y==105],[norm(title(assigned[k]))])
            if production and handling[k]!='Standard':
                same('special designation',head.removesuffix(' (continued)'),handling[k])
                if 'continued' not in head:
                    found.append(k)
                    if control and handling[k]=='Special Purchase':
                        body = ' '.join(t for *_,t in text)
                        for marker in ('Pack the toys','start the bag with the special purchase','First choice','Second choice'):
                            same('purchase '+marker,marker in body,True)
                    else:
                        same('no ordinary pull',any('Do not pull' in t for *_,t in text),True)
            elif head.startswith('Wish list'):
                same('ordinary packing',handling[k],'Standard')
                same('printed priority',head.removesuffix(' (continued)'),
                     'Wish list'+(' · '+rows[k]['Priority Level'] if day==2 else ''))
                if 'continued' not in head:
                    found.append(k)
            else:
                content[k].extend(t for x,y,z,t in text if 170<y<750)
            if control and day==2 and any(t=='Get your sticker at QA' for *_,t in text):
                qa_steps.append(k)
            two = len(packing[k][0])==4
            tables[k].extend(grid(text,lines,'Child',[78,165,220]+([357] if two else [])))
            attachments[k].extend(imgs)
        same('numbered pages',verify_pages(footer_sequence),True)
        same('packing roster',Counter(found),Counter(expected))
        if production and day==2:
            same('standard priority order',found,sorted(expected,key=lambda k:(int(rows[k]['Priority Level'][-1]),int(k))))
        print(group,'plain pages',len(footer_sequence),'stickers',len(stickers))
        if control:
            same('numeric sticker order',stickers,[k for k in sorted(expected,key=int) for _ in range(2)])
            if day==2:
                same('standard QA stickers',qa_steps,found)
        same('sticker copies',Counter(stickers),Counter({k:2 for k in expected}))
        for k in expected:
            check_rows('packing',tables[k],packing[k])
            same('packing uploads',attachments[k],[] if production else images[k])
            if docs[k] and not production:
                # Sorting volunteers receive a version with family surnames removed.
                names = rows[k]['Family Name'].split()
                for child in snapshots[1][k]['children']:
                    names.extend(child['name'].split()[1:])
                safe = ' '.join(docs[k])
                for word in names:
                    if len(word)>1:
                        safe = re.sub(r'\b'+re.escape(word)+r'\b','[removed]',safe,flags=re.I)
                same('Word upload',norm(safe),norm(' '.join(content[k])))

    if control:
        master = []
        for i,(text,_,_) in enumerate(pages('Master Packing Control List')):
            if not i:
                same('master lead',any(t.startswith('Jaycee lead') for *_,t in text),True)
            stages = [t for x,y,z,t in text if x==447 and t!='Stage']
            actual = checkin_rows(text)
            same('master stages',len(stages),len(actual))
            master.extend(zip(actual,stages))
        same('root master exact union',master,sorted(controls,key=lambda item:int(item[0][0])))
        same('master family and child counts',(len(master),len(set(r[0] for r,_ in master)),sum(r[1] for r,_ in master)),
             (673,673,1825))

    printed = Counter()
    index = -1
    for text,lines,_ in pages('Committee/Toy demand'):
        for x,y,z,t in text:
            if x==75:
                if t=='Toy':
                    index = min(1,index+1)
                else:
                    cells = [int(next((v for a,b,_,v in text if b==y and a==228+45*i),'0')) for i in range(7)]
                    same('inventory sum',sum(cells[:-1]),cells[-1])
                    for i,value in enumerate(cells[:-1]):
                        printed[index,norm(t),i] += value
    same('inventory differences',sum((printed-inventory).values())+sum((inventory-printed).values()),0)
    categories = [norm(t) for text,_,_ in pages(('Standard Packing Packets' if production else 'Sorting volunteers')+'/Toy categories') for x,y,z,t in text if x==100]
    same('categories',Counter(categories),Counter({t for _,t,_ in inventory if t!='asklead'}|({'infant','teen'} if control else set())))
    same('PDF manifest',set(manifest),{str(p.relative_to(root)) for p in root.glob('**/*.pdf') if 'work' not in p.relative_to(root).parts})
    if audit.failures:
        print(dict(audit.failures))
        raise SystemExit(1)
    output = root/'Committee'
    def write(name,header,entries):
        with (output/(name+'.csv')).open('w',encoding='utf-8-sig',newline='') as stream:
            writer = csv.writer(stream)
            writer.writerow(header)
            writer.writerows(entries)
    write('Families',['Entry ID','Children','Assignment','Gifts','Priority','Hold status','Packing stage'],family_rows)
    write('Children',['Entry ID','Child slot','Assignment','Gifts','Priority','Follow up','Packing stage'],child_rows)
    write('Committee follow up',['Entry ID','Child slot','Assignment','Gifts','Priority','Follow up','Packing stage'],
          [r for r in child_rows if r[5]])
    write('Restored families',['Entry ID','Children','Assignment','Gifts','Priority','Hold status','Packing stage'],
          [r for r in family_rows if r[0] in restored])
    write('Schedule',['Route','Type','Families','Buildings','Minutes','Minutes over 195','Return'],
          [[r['number'],'Short' if r['short'] else 'Standard',len(r['stops']),r['places'],round(r['duration'],2),
            round(max(0,r['duration']-195),2),'%02d:%02d'%divmod(round(r['finish']),60)] for r in routes])
    write('PDF checksums',['File','Pages','SHA256'],[[n,*item] for n,item in manifest.items()])
    print(len(manifest),'PDFs',sum(n for n,_ in manifest.values()),'pages')
    print('Children by stage',dict(Counter(r[-1] for r in child_rows)))
    print('Verified comparisons',dict(audit.tests))
    print('Source SHA256',digest(source.read_bytes()))


if __name__=='__main__':
    os.umask(0o077)
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--csv',type=Path)
    mode.add_argument('--check-receipt',action='store_true')
    parser.add_argument('--run',type=Path,required=True)
    options = parser.parse_args()
    if options.check_receipt:
        with (options.run/'Committee'/'PDF checksums.csv').open(encoding='utf-8-sig',newline='') as stream:
            entries = list(csv.DictReader(stream))
        if not receipt_matches(options.run,entries):
            raise SystemExit('The PDF set differs from the saved committee receipt.')
        print(len(entries),'unchanged PDFs and',sum(int(r['Pages']) for r in entries),'pages')
    else:
        inspect(options.csv,options.run)
