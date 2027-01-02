# 28 Weeks Of Legislation

Phone app for the 28 Weeks Of Legislation field guide (V17.0, 04/11/2026). Not endorsed by WAPOL.

## What it does
- Searches the whole guide by word, section (`s68 CIA`), drug or infringement code (`703`). Common slang and misspellings work.
- Drink & drug driving, Young offenders, CIR & ODIR: questions that lead to the offence, penalty and next steps, the options open before court, or whether a person can have a drug diversion notice.
- Search warrant: a tick-off checklist from the briefing to the paperwork, with the words to say on camera. Ticks stay on the phone for 12 hours. No names, addresses or notes are kept.
- Crashes (coming soon): a holding page that lists the guide's crash entries until the workflow is written.
- Offence cards: penalty, infringement and arrest for 248 offences.
- Rights and requirements: caution, s28, s30, s31, s70, s72, s137/138, breath test requirements and orders in large text.
- No Authority to Drive: questions that lead to one of the 29 field guide outcomes.
- Drug lookup: 57 substances with Schedule and offence section.
- FV Workflow & 1-9's: two tabs. FV Workflow asks questions that lead to FVIR, IR or CAD write-off, with next steps. 1-9's asks the five FV information questions, takes optional details and makes text to edit and copy. Answers stay in memory and clear when the app closes. Outcomes and text match the FV Pathway app and OneForce Core.
- Works with no signal after the first visit.
- Colour shows the subject: blue powers and rights, green crime, purple drugs and liquor, orange road, pink people. Inside an entry: gold penalty, blue infringement and words to say, red serious offence or "must not", green defence, grey note.
- Emphasis (`dress` in `js/app.js`) marks words already in the guide: must, must not, reasonable suspicion, time limits, and the closing "and" / "or" of list items. It adds no words.
- Animations stop when the phone has Reduce Motion on. Pinch to zoom is off; About has three text sizes.

## Use on an iPhone
Open the link in Safari, tap Share, then **Add to Home Screen**. Open it once from the new icon while you have signal.

## Privacy
Nothing searched, ticked or saved leaves the phone. Saved and recent entries, text size and colours sit in the browser's own storage. There are no accounts, no analytics and no AI answers.

## Files
- `data/guide.json`: every chapter, entry, offence card, licence outcome and drug. One record per line.
- `js/search.js`: search, Act abbreviations and the slang list (`SAME`).
- `js/app.js`: screens and tools.
- `js/fv.js`: FV Workflow rules, next steps and the 1-9's. `node tools/fvcheck.js path/to/fv/index.html` compares every outcome, and 20,000 random sets of 1-9's answers, with the FV Pathway app.
- `js/ride.js`: E-scooters & e-bikes, the workflow and the quick guide. `node tools/ridecheck.js` walks every path and checks the amounts, links and seizure rules. When the Regulations change, update the amounts in both files.
- `js/flow.js`: the question engine for the next three. `js/drink.js`: Drink & drug driving. `js/young.js`: Young offenders and the Schedule 1 and 2 lists. `js/divert.js`: CIR & ODIR. `node tools/flowcheck.js` walks every path and compares the penalties with the guide. `python3 tools/flowtest.py` runs them in a browser. When the law changes, update the amounts here as well as in the guide.
- `js/warrant.js`: the Search warrant checklist. Each step is one line in `ST`. `node tools/warrantcheck.js` checks the links, sections and the points the Act decides. `python3 tools/warranttest.py` runs it in a browser.
- `sw.js`: offline copy.
- Writing style, kept the same everywhere: s128 CIA, r65 RTC, $36,000, 60 PU, a space before the Act and a plain hyphen. `python3 tools/uniform.py src/guide.html` applies it to the guide page. `python3 tools/looktest.py` checks every page on screen for it, and tests the Home, entry, Offences and Chapters layouts.
- `tools/`: scripts that turn the published guide page into `data/guide.json`. Save the page as `src/guide.html`, then run `python3 tools/extract.py`, `python3 tools/build_data.py`, `node tools/check.js` and `python3 tools/test.py`. `tools/order.json` holds the entry order the hand-set lists in `build_data.py` count by, so leave it as it is when entries are added.

## Change the About page wording

1. Open `about.md` in this repository and tap the pencil.
2. Change the wording. The notes at the top of the file explain the few symbols it uses.
3. Tap **Commit changes**.

There is no version number to change. GitHub rebuilds the site, then phones pick up the new wording the next time they open the app with signal. `python3 tools/abouttest.py` tests this.

## Release an update
1. Change the content.
2. Change `VERSION` in `sw.js` and `BUILD` in `js/app.js`. After a law check, change "law checked to" in `js/app.js` and the law versions in `tools/build_data.py`.
   After adding a chapter, add its colour at the same position in `FAM` in `js/app.js`.
3. Push. Phones download the new version the next time they open the app with signal, then show an **Update** button.

## Arrest line on offence cards
The app applies s128 CIA to the penalty in the guide: 5 years or more is a serious offence (s128(1)(a)), and anything less falls under s128(3). Offences listed in s128(1)(b) to (d) and offences with their own arrest section (such as s49(3) RTA) are set by hand in `tools/build_data.py`.

## Fonts
Atkinson Hyperlegible Next and Montserrat, both under the SIL Open Font License (`fonts/`).
