from pathlib import Path

path = Path("index.html")
source = path.read_text(encoding="utf-8")
replacements = [
    ('generationLanguage("កំពុងបង្កើតតន្ត្រីរបស់អ្នក","Creating your music")', 'generationLanguage("កំពុងបង្កើតចម្រៀងរបស់អ្នក","Creating your song")'),
    ('generationLanguage("AI កំពុងរៀបចំ Melody, Vocal និង Arrangement។ អ្នកអាចទុកឱ្យប្រព័ន្ធដំណើរការបន្តបាន។","AI is preparing the melody, vocals and arrangement. You can leave this screen while it continues.")', 'generationLanguage("សូមរង់ចាំបន្តិច... ចម្រៀងរបស់អ្នកកំពុងត្រូវបានរៀបចំ។","Your song is taking shape. This may take a little while.")'),
    ('generationLanguage("កំពុងដំណើរការ • សូមរង់ចាំ","In progress • Please wait")', 'generationLanguage("សូមរង់ចាំបន្តិច...","Please wait a little...")'),
    ('generationLanguage("សំណើត្រូវបានទទួលហើយ","Your request has been received")', 'generationLanguage("ចម្រៀងរបស់អ្នកកំពុងត្រូវបានបង្កើត","Your song is being created")'),
    ('generationLanguage("បទចម្រៀងនៅតែអាចកំពុងដំណើរការនៅខាងក្រោយ។ សូមចូល My Songs ដើម្បី Refresh និងពិនិត្យស្ថានភាព។","Your song may still be processing in the background. Open My Songs and refresh to check its status.")', 'generationLanguage("ចំណាយពេលបន្តិចទៀត។ អ្នកអាចចូល My Songs ដើម្បីពិនិត្យបទចម្រៀងរបស់អ្នក។","This is taking a little longer. You can check My Songs for your track.")'),
    ('generationLanguage("កំពុងរង់ចាំលទ្ធផលពី Music Engine","Waiting for the music engine")', 'generationLanguage("កំពុងរៀបចំ...","Almost there...")'),
    ('generationLanguage("SAMBATH AI MUSIC កំពុងផ្ញើសំណើទៅ Music Engine។ សូមកុំបិទទំព័រនេះក្នុងពេលកំពុងភ្ជាប់។","SAMBATH AI MUSIC is sending your request to the music engine.")', 'generationLanguage("សូមរង់ចាំបន្តិច... ចម្រៀងរបស់អ្នកកំពុងត្រូវបានរៀបចំ។","Your song is taking shape. This may take a little while.")'),
    ('generationLanguage("ជំហានទី ១ • ភ្ជាប់ Music Engine","Step 1 • Connecting to music engine")', 'generationLanguage("កំពុងបង្កើតចម្រៀង...","Creating your song...")'),
    ('generationLanguage("កំពុងផ្ញើសំណើ...","Sending your request...")', 'generationLanguage("កំពុងបង្កើតចម្រៀង...","Creating your song...")'),
    ('generationLanguage("ជំហានទី ២ • កំពុងបង្កើត Melody និង Vocal","Step 2 • Generating melody and vocals")', 'generationLanguage("សូមរង់ចាំបន្តិច...","Please wait a little...")'),
    ('generationLanguage("សំណើបានចូលដំណើរការ។","Your request is now processing.")', 'generationLanguage("ចម្រៀងរបស់អ្នកកំពុងត្រូវបានបង្កើត...","Your song is being created...")'),
]
for old, new in replacements:
    source = source.replace(old, new)

css = """
/* Final candidate generation waiting screen */
.result{margin-top:18px;padding:25px 20px;border-radius:22px;background:radial-gradient(circle at 50% 0%,rgba(214,184,121,.13),transparent 55%),linear-gradient(145deg,#1b1711,#0d0b09)}
.result.show{text-align:center}
.generation-card-head{flex-direction:column;align-items:center;gap:13px}
.generation-art{width:66px;height:66px;flex-basis:66px;border-radius:50%;font-size:30px;animation:studioPulse 2.4s ease-in-out infinite}
.generation-title{font-size:20px;margin-top:5px}
.generation-message{max-width:360px;margin:13px auto 18px;line-height:1.75}
.generation-progress{max-width:420px;height:4px;margin:0 auto}
.generation-step{display:none!important}
.generation-actions{justify-content:center;margin-top:18px}
@keyframes studioPulse{0%,100%{transform:scale(1);box-shadow:0 0 0 7px rgba(214,184,121,.055)}50%{transform:scale(1.045);box-shadow:0 0 0 12px rgba(214,184,121,.025)}}
@media(prefers-reduced-motion:reduce){.generation-art,.generation-progress.is-active span{animation:none}}
"""
if "Final candidate generation waiting screen" not in source:
    source = source.replace("</style>", css + "\n</style>", 1)
path.write_text(source, encoding="utf-8")
