/* The lessons. view: [label, kind, name or names, note]. kind: img, clip, stack, heart, wall, lab, brain, duke, trials. A view can carry a drawing beside the real picture as a fifth item. */
export const LESSONS = [
  {
    t: 'One valve, two diseases', view: [
      ['Infected', 'clip', 'veg-bio', 'Infected masses on a tissue valve, seen by echo from the esophagus (TEE). They move with every beat.', 'heart-infected'],
      ['Sterile', 'clip', 'young-1', 'A sterile mass on the mitral valve of a 20-year-old with lupus. The top of the picture is the left atrium.', 'heart-sterile']],
    p: ['Infective endocarditis is an infection of the inner surface of the heart by a germ. It is most often on a person’s own valve, an artificial valve or a device in the heart.',
      'Nonbacterial thrombotic endocarditis (NBTE, also called marantic or sterile) is a growth on a valve made mainly of platelets and fibrin, with no germ. It comes with cancer, autoimmune disease and other states in which blood clots too easily. In lupus and antiphospholipid syndrome it is called Libman–Sacks endocarditis, and the immune system can also inflame the valve itself.',
      'Both throw pieces to the brain, and a stroke can be the first sign of either. The scan and the echo can look alike. The care is different, so the question to settle early is: infected or sterile?'],
    table: [['Clue', 'Leans infected', 'Leans sterile'], ['The person', 'Fever, damaged or artificial valve, injected drugs, poor teeth', 'Cancer, lupus, antiphospholipid antibodies, clots in veins'], ['Blood', 'The same germ in several cultures', 'Cultures stay negative without earlier antibiotics, and a full search finds no germ'], ['Valve', 'Torn or leaking leaflet, abscess', 'Leaflet intact, masses near the closing line'], ['Brain vessels', 'An aneurysm that looks infected, most often far out on a branch. A strong clue', 'Finding no aneurysm says little. Most people with infection have none found either']],
    end: ['Each clue leans, and none decides alone. The clues are also related to each other, so they do not simply add up. Sometimes the honest answer is that both remain possible, and the next test matters more than a label.'],
    ref: ['esc', 'nbte'] },
  {
    t: 'Watch it unfold', view: [['Moving model', 'lab']],
    p: ['Choose a growth and a course, then drag the day. Switch between the three scans to see what each one can show.'],
    list: ['Diffusion MRI shows fresh infarcts.', 'Blood-sensitive MRI (SWI or T2*) shows microbleeds as black dots.', 'An angiogram shows the arteries. A catheter angiogram is the most sensitive test for an infected aneurysm. CT and MR angiography can miss a small one, and an aneurysm can form after a normal scan.'],
    end: ['In infective endocarditis, emboli are most likely in the days around the diagnosis. The guideline puts the risk 10 to 20 times higher on the day before and after antibiotics start than two weeks before or after. It falls over the first two weeks of treatment. This does not mean that antibiotics cause emboli. Treatment starts when the disease is at its most active.', 'A real person may have none of these findings, or all of them on the first day. The model shows seven possible courses, and none is a forecast. It does not say how common each one is.'],
    ref: ['esc'] },
  {
    t: 'Read the infarcts', view: [
      ['Infected', 'img', ['ie-dwi', 'ie-dwi-low'], 'Infective endocarditis. Small infarcts in both hemispheres and the cerebellum: the three-territory sign.'],
      ['Sterile', 'img', ['nbte-dwi'], 'NBTE. Large infarcts (arrows) and small ones (arrowheads) in both hemispheres. The arrows come from the article.'],
      ['Model', 'brain', 'dwi', 'Drawn infarcts on a real healthy brain. The mix of sizes is typical of each disease, and either one can look like the other.']],
    p: ['Infarcts in both carotid territories and the back of the brain at once suggest that emboli come from the heart, or that the blood clots too easily.',
      'Two hospitals looked back at the MRI scans of their patients. Boston compared 27 episodes of infective endocarditis with 9 people with NBTE (2002). The Mayo Clinic described 84 people with a stroke and NBTE from cancer (2025):'],
    table: [['Infarcts', 'Infective, 2002 (27)', 'NBTE, 2002 (9)', 'NBTE from cancer, 2025 (84)'], ['None', '2', '0', 'Not included'], ['A single one', '6', '0', '6 (7%)'], ['Several in one territory', '2', '0', '7 (8%)'], ['Tiny dots, scattered', '8', '0', '14 (17%)'], ['Small and larger, scattered', '9', '9', '57 (68%)']],
    end: ['Scattered infarcts of mixed size are the most common picture in NBTE, but no row belongs to one disease. In the larger study about one person in six with NBTE had a single infarct or infarcts in one territory. The small study had none, which shows how much 9 people can miss.',
      'These are separate groups of selected people, so the columns cannot be used to work out how well a pattern predicts a disease. Everyone with NBTE here had cancer. Much less is known about the pattern in lupus or antiphospholipid syndrome.',
      'The three-territory sign is often taught as a sign of cancer. In a later study that looked back at 135 people with infective endocarditis and a stroke who had an MRI, 86 (64%) had it too.'],
    tip: 'Infarcts in three territories: look at the valves, and take blood cultures. The pattern alone does not prove cancer or a clotting disorder. Let the history, the exam and the first tests decide how far to search for them.', ref: ['dwi', 'oak', 'sign'] },
  {
    t: 'Count the black dots', view: [
      ['Microbleeds', 'img', ['mb-t2'], 'T2* MRI of a 69-year-old woman with infective endocarditis. The black dots are microbleeds.'],
      ['Model', 'brain', 'swi', 'Drawn microbleeds on a real healthy brain. Compare the infected and the sterile side.']],
    p: ['Microbleeds are small dark dots on blood-sensitive MRI. They usually mark what is left of tiny bleeds in the past. A dot does not mean that the brain is bleeding now.', 'One hospital looked back at 115 people with infective endocarditis of the left side of the heart who had an MRI, and 66 (57%) had microbleeds. They were almost as common in people with no neurologic symptoms. The authors left out dots that were there before and dots in the deep places typical of high blood pressure. The study does not tell us about the right side of the heart.',
      'Many microbleeds next to fresh infarcts lean toward infection. They are not proof. High blood pressure and amyloid angiopathy also cause them.',
      'In NBTE they may be less common. The Mayo Clinic study from the last lesson reported them in 5 of 84 people (6%) with a stroke and NBTE from cancer. The two studies chose their patients and counted microbleeds in different ways, so 57% and 6% are not a direct comparison.',
      'In the ESC guideline, microbleeds alone are not a reason to delay valve surgery.'],
    tip: 'Ask for SWI or T2* in every MRI for suspected endocarditis.', ref: ['mri', 'oak', 'esc'] },
  {
    t: 'An aneurysm far from the center', view: [
      ['What happens', 'wall', '', 'Drawing of a small artery in the brain. Drag the slider to follow both pieces.'],
      ['Real angiogram', 'img', ['cat-dsa-3'], 'A small infected aneurysm on a far branch of the middle cerebral artery. The arrow comes from the article.']],
    p: ['Most aneurysms sit at the base of the brain, where big arteries split. An infected (mycotic) aneurysm often sits far out on a small branch, where an infected piece got stuck. It can also sit near the center, as one practice case shows.',
      'Small infected aneurysms can be missed on CT and MR angiography. An older study of 142 people compared both with a catheter angiogram. It looked at brain aneurysms of every kind, not infected ones, and both tests missed many under 5 mm. Scanners have improved since then, so its numbers do not apply to infected aneurysms today.',
      'A catheter angiogram should be considered when suspicion stays high although CT or MR angiography is negative. The ESC guideline also supports it when a person with infective endocarditis has a fresh bleed in the brain.'],
    tip: 'A bleed near the surface of the brain plus a fever: ask for the arteries, and do not stop at one negative scan.', ref: ['esc', 'white'] },
  {
    t: 'When it bleeds', view: [
      ['Bleed', 'img', ['mb-ct', 'mb-cta'], 'The same woman as in “Count the black dots”, four days later. Left: a large new bleed. Right: CT angiography with a small aneurysm (arrow).'],
      ['Four days before', 'img', ['mb-mra'], 'Her MR angiogram four days earlier. No aneurysm was seen.']],
    p: ['Bleeding in infective endocarditis has three common paths: an infarct that turns bloody, an infected aneurysm that bursts, and an infected artery wall that gives way without an aneurysm.',
      'That is one reason why ESC advises against thrombolysis in infective endocarditis. The 2026 AHA/ASA stroke guideline lists symptoms that fit infective endocarditis as an absolute contraindication.',
      'NBTE can bleed too, mostly when a large infarct turns bloody. A burst aneurysm on a far branch would be unusual and should make you doubt that the growth is sterile.'],
    tip: 'New headache, drowsiness or a new deficit in endocarditis: scan again, with the vessels.', ref: ['mri', 'ais', 'esc'] },
  {
    t: 'Four kinds of blood', view: [
      ['Convexity', 'img', ['staph-ct'], 'Convexity subarachnoid hemorrhage: a line of blood in a groove on the surface of the brain. Infective endocarditis, plain CT.'],
      ['In an infarct', 'img', ['staph-dwi', 'staph-swi'], 'The same person. Left: diffusion MRI with fresh infarcts. Right: blood-sensitive MRI with blood inside some of them.'],
      ['Lobar', 'img', ['mb-ct'], 'Lobar hemorrhage: a large bleed in the outer part of the brain. This person had an infected aneurysm.'],
      ['Microbleeds', 'img', ['mb-t2'], 'Microbleeds: black dots on T2* MRI. They do not show on CT.']],
    p: ['All four occur in infective endocarditis, and none is unique to it. What the blood looks like tells you where to search next.'],
    table: [['Blood', 'Where it is', 'Think of', 'Next question'], ['Convexity subarachnoid', 'In a groove near the top of the brain', 'Infected aneurysm or inflamed artery, amyloid angiopathy, RCVS, blocked vein', 'What do the arteries and veins show?'], ['Bleeding into an infarct', 'Inside an area that is bright on diffusion', 'An embolus of any kind, more after reperfusion or an anticoagulant', 'Where did the embolus come from?'], ['Lobar', 'In the outer part of the brain', 'Aneurysm on a far branch, amyloid angiopathy, tumor, blocked vein, high blood pressure', 'Is there an aneurysm at its edge?'], ['Microbleeds', 'Dots of a few millimeters', 'Infective endocarditis, amyloid angiopathy, high blood pressure', 'Are there fresh infarcts too?']],
    end: ['In the study of 115 people, 14 had subarachnoid blood, and in 12 of them it was on the convexity.'],
    tip: 'Name the kind of blood before you name the cause.', ref: ['mri'] },
  {
    t: 'Look outside the brain', view: [
      ['Sole', 'img', ['skin-janeway'], 'Flat dark spots on the sole, reported as Janeway lesions.'],
      ['Leg', 'img', ['skin-osler'], 'Tender red bumps, reported as Osler nodes.'],
      ['Nail', 'img', ['skin-splinter'], 'A splinter hemorrhage under the nail (arrow).'],
      ['Chest', 'img', ['cons-ct'], 'A different person, with NBTE. Spread of a lung cancer to the lining of the right chest (arrow).']],
    p: ['The first three photos show one 29-year-old who injected drugs. The findings are easy to miss and take a minute to look for.'],
    table: [['Look for', 'What it suggests'], ['Fever, new murmur, spots on palms and soles, splinters', 'Infection. Each is absent in many people with it'], ['Infarcts in the spleen or kidney', 'Emboli from the heart. Seen in both diseases'], ['Weight loss', 'Cancer, and also months of slow infection'], ['Clots in leg veins or lungs', 'Blood that clots too easily, so leans sterile'], ['Low platelets, long aPTT', 'Antiphospholipid antibodies. Sepsis also lowers platelets']],
    ref: ['esc', 'nbte'] },
  {
    t: 'Four traps', view: [
      ['The case', 'clip', 'cons', 'Small thickenings near the closing line of the valves in a 78-year-old man with pneumonia.', 'heart-sterile'],
      ['His X-ray', 'img', ['cons-xray'], 'A shadow low in the right lung (arrow), first read as pneumonia.']],
    p: ['This man had one positive culture bottle out of two, with a common skin germ, and was going to get weeks of antibiotics. CT then showed a lung mass with spread to bone. The culture was judged to be contaminated.'],
    list: ['One bottle with a skin germ is weak evidence. The same germ in several sets is strong.', 'Antibiotics before cultures are the most common reason for negative cultures in a true infection. Take the blood first.', 'Cancer and lupus can cause a fever, and people with either can also catch an infection.'],
    ref: ['esc', 'acc'] },
  {
    t: 'When cultures stay negative', view: [
      ['Aneurysm', 'img', ['cat-dsa-1'], 'An aneurysm far out on an artery of a man whose blood cultures were negative. The cause was Bartonella. He is one of the practice cases.'],
      ['Tissue', 'img', ['cat-surgery'], 'Removing one of his aneurysms. DNA of the germ was found in the tissue.']],
    p: ['Negative cultures support NBTE only after a proper search for a germ. The two common reasons for a negative culture in a true infection are antibiotics given first and germs that do not grow in routine bottles.', 'The 2025 AHA statement suggests this order:'],
    list: ['Take at least two, ideally three, sets of blood cultures before antibiotics. Do not hold back urgent antibiotics in a very ill person.', 'Do an echo through the chest and one from the esophagus.', 'Ask about cats, fleas, farm animals, raw milk, homelessness, travel, earlier heart surgery and earlier antibiotics.', 'If cultures are still negative after 72 hours, test for antibodies to Bartonella and Coxiella, and to Brucella where it occurs.', 'Consider DNA tests on blood: PCR for one germ, or sequencing that looks for many. An infection specialist should help to read the result.', 'If a valve or an embolus is removed, send it for stains, culture, pathology and DNA tests.'],
    end: ['ESC asks for three sets, 30 minutes apart, and proposes a similar search. When it finds no germ, look for cancer, lupus and antiphospholipid antibodies. Start that search earlier if the picture suggests it.'],
    tip: 'Write “cultures negative so far”, and say whether antibiotics came first.', ref: ['bcne', 'esc'] },
  {
    t: 'Score it: the Duke criteria', view: [['Checklist', 'duke']],
    p: ['The 2023 Duke-ISCVID criteria sort people into definite, possible or rejected infective endocarditis. They were made to classify cases in the same way everywhere. They support a decision at the bedside and do not replace it.',
      'Tick what a person has. Then load the example of NBTE and see what happens.'],
    end: ['A sterile mass counts as a major imaging criterion, and its emboli count as a minor one. So NBTE can score as possible infective endocarditis. The 2025 AHA statement makes the same point.', 'The checklist is shortened. The paper lists the typical germs and more details for each line.'],
    ref: ['duke', 'bcne'] },
  {
    t: 'What the guidelines say', view: [
      ['Before and after', 'img', ['regress'], 'One person with NBTE. Top: masses on the aortic valve and a severe leak while on a direct oral anticoagulant. Bottom: both gone after a change to low-molecular-weight heparin. One person cannot prove that the drug did it.'],
      ['After 4 weeks', 'img', ['young-after'], 'The heart of the 20-year-old from the first lesson, after four weeks of anticoagulation. The masses are no longer seen.']],
    p: ['Most of this advice rests on observational studies and expert opinion. Trials are rare. For the treating team it is a starting point, not an order.'],
    table: [['Question', 'Infected', 'Sterile'], ['Thrombolysis', 'Not recommended (ESC). An absolute contraindication when symptoms fit infective endocarditis (AHA/ASA 2026)', 'No specific advice. Active cancer and abnormal clotting are weighed separately'], ['Thrombectomy', 'May be considered (ESC). Do not wait for an echo or cultures if the person qualifies. Send the clot for culture and pathology', 'No specific advice. The clot can help the diagnosis'], ['Anticoagulant', 'The infection is not a reason to start one. For people who already take one, ESC and ACC/AHA differ', 'Should be considered in all, weighed against bleeding (ESC). The choice depends on the cause, as below'], ['The cause', 'Antibiotics, after blood cultures if they can be taken at once', 'Treat the cancer or the lupus'], ['Surgery', 'Not delayed after an ischemic stroke if there is a pressing reason, no coma and no bleed. After a bleed, a delay of over a month is preferred if possible. Urgent surgery is considered if the person is unstable and may recover well', 'Role debated. Considered for a severe leak or large masses']],
    end: ['On anticoagulants in infective endocarditis: with a stroke, ACC/AHA calls a temporary stop reasonable. ESC advises to continue if there is another reason for the drug and nothing speaks against it, to stop it for major bleeding, and to prefer heparin when surgery is near.',
      'On surgery after a brain bleed: unstable means heart failure, uncontrolled infection or a persistently high risk of emboli. If surgery waits, ESC advises another CT or MRI after 1 to 2 weeks, or earlier if the person gets worse. Four weeks is not a fixed rule.',
      'On anticoagulants in NBTE, by cause: in cancer, heparin is usually favored, but good comparisons are few. ESC wrote in 2023 that no data support the direct oral drugs. A study from 2025 looked back at 3,130 hospital patients and found no significant difference between the drug groups. It is weak evidence. It picked people by codes for unspecified endocarditis, so many may not have had NBTE. It compared the drugs they took at home, and only 214 took heparin. In a small study from 2026, masses shrank or went away in 3 of 4 people on low-molecular-weight heparin. That is an idea to test, not a comparison. In antiphospholipid syndrome with a stroke, warfarin is generally preferred, for the reasons in the next lesson.',
      'A large fresh infarct, active bleeding or very abnormal clotting can make any anticoagulant unsafe for a time. The start is then decided for each person.'],
    ref: ['esc', 'acc', 'ais', 'aha', 'tran', 'frydas'] },
  {
    t: 'What the trials show', view: [['Three trials', 'trials']],
    p: ['Randomized trials in this field are few and small. These three are cited most. Each one answers a narrower question than it seems to.'],
    table: [['Trial', 'What it can tell you', 'What it cannot'], ['EASE, 2012', 'Surgery within 48 hours lowered the sum of hospital deaths and emboli in people with severe valve disease and large vegetations', 'When to operate after a major stroke, because those people were left out. Deaths alone did not differ, and 77% of the usual care group also had surgery, only later'], ['TRAPS, 2018', 'Rivaroxaban did worse than warfarin in antiphospholipid syndrome with all three antibodies', 'What to do in NBTE from cancer'], ['ASTRO-APS, 2022', 'More strokes on apixaban than on warfarin in antiphospholipid syndrome with earlier clots', 'A firm size of the difference. The dose and the entry rules changed during the trial']],
    end: ['TRAPS and ASTRO-APS both stopped early, and neither was a trial of NBTE. No randomized trial has compared anticoagulants in NBTE.', 'No evidence from trials is not the same as evidence of harm. It means that the choice rests on weaker studies, the cause and the person.'],
    ref: ['ease', 'traps', 'astro'] }
];
