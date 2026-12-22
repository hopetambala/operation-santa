---
title: Privacy and what leaves the computer
parent: Reference
nav_order: 4
description: "Where family data lives, what the app sends over the internet, and what volunteers should never share."
---

# Privacy and what leaves the computer
{: .no_toc }

1. TOC
{:toc}

## Where the data lives

- **[Print only]({{ '/printing/print-only/' | relative_url }})** compares previous PDFs locally. Ending the session discards sign-ups, edits and drawings. Protect the original export and any PDFs you saved. The season purge cannot remove them.
- **The season file** (`.opsanta`) is encrypted with the season passphrase. Without it, the file is unreadable.
- **Backups** are encrypted the same way, kept in the app's own data folder, and deleted by the purge.
- **Cleanup packets** are encrypted with their own passphrase and hold only letters, wishes and drawings.
- **The computer's keychain** (Keychain on a Mac, Credential Manager on Windows) holds the season passphrase only if you ticked "Remember on this computer", and the Airtable token if you saved one. Neither goes in the season file.
- **Exported PDFs and CSVs are not encrypted.** See [Files and formats]({{ '/reference/files/' | relative_url }}).

## What the app sends over the internet

| To | What | When |
|---|---|---|
| US Census geocoder | Street, city, state and ZIP. No names, units, phones or letters. | After **Accept import** and when you click **Look up N addresses** in Address review. Pickup families aren't sent at all |
| OpenStreetMap (Nominatim) | Street, city, state and ZIP of addresses the Census couldn't find | During address lookup for unmatched addresses |
| OpenStreetMap map tiles | Map-image requests include the zoom level and tile coordinates. These identify the displayed area. The tile server also receives ordinary network metadata such as the IP address. Tile URLs contain no family names, phone numbers or letters. | When the Address review map is displayed, panned or zoomed |
| Airtable | Requests to read the sign-ups table, with the read-only token | **Sync Airtable**, and refreshing expired drawing links. Both only with Settings ▸ Advanced ▸ "Airtable Sync" on |
| Airtable's file links | Requests to download each upload | After each import |
| GitHub | A check for a new version | When the app opens, and **Check for updates** (downloaded copies only) |

The bundled Pasadena-area road network computes driving times and route lines on your computer. Route planning does not send pins to an external routing service. Selected road legs are kept in the encrypted season. The app does not collect usage analytics.

The route links behind **QR codes for phones** and the QR codes on each packet's cover are Google Maps links that contain the route's addresses, but no names. Google receives them only when a team lead opens one.

## Rules for volunteers

- Never put real family details in an email, chat, shared document, bug report or screenshot. Use a season containing only fictional families for screenshots and questions.
- Share a passphrase separately from its file: the file by email or drive, the passphrase by phone or text.
- Keep the season passphrase in the club's password manager, and a sealed copy with the treasurer.
- Lock the season (**avatar** ▸ **Lock now**) when you step away. It locks itself after 30 minutes.
- Give sorters [Entry ID stickers]({{ '/printing/toy-sorting/' | relative_url }}#print-extra-stickers). Keep the list that connects IDs to names and the detailed packet labels with the committee. Collect and shred unused stickers.
- Review [wish lists and uploaded letters]({{ '/printing/toy-sorting/' | relative_url }}) before sharing them with sorters. Both days show first names, recorded ages, short Entry IDs, toy choices and any **Notes from the parent**. Photos and PDF pages can contain handwritten personal details. Day 2 also shows the income and fire answers. Give sorters the Entry ID stickers. Keep the last-name roster at the QA table and private letters and detailed labels with the committee.
- Shred printed packets after December 26, delete exports, and [purge]({{ '/after-the-season/purge/' | relative_url }}) the season by January 31.
