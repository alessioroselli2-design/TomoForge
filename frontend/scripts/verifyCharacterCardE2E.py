"""Optional local acceptance test for the compiled TomoForge character flow.

Usage: python scripts/verifyCharacterCardE2E.py --chromium /path/to/chromium
Requires Python Playwright, Pillow and an installed Chromium. Build first.
All requests are intercepted in memory; no production API, database or external
service is contacted. Output contains only synthetic cards and proofs.
"""
import argparse
import json,mimetypes,re
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright,expect
from PIL import Image
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--build',type=Path,default=Path(__file__).resolve().parent.parent/'build')
parser.add_argument('--output',type=Path,default=Path('/tmp/tomoforge-character-e2e'))
parser.add_argument('--chromium',default=None,help='Optional Chromium executable; otherwise use Playwright default')
args=parser.parse_args()
build=args.build.resolve();out=args.output.resolve();out.mkdir(parents=True,exist_ok=True)
assert (build/'index.html').is_file(), 'Compile the frontend first'
# All requests intercepted. No real network, cloud service, credentials or writes.
origin='http://tomoforge.test'; card={}; writes=[]; errors=[]; unknown=[]
src={'edition':'2014','title':'Fixture locale','page':100}
catalog={'edition':'2014','classes':[{'name':'Ladro','source':src,'progression':[{'level':1,'label':'Attacco Furtivo'}]},{'name':'Mago','source':src,'progression':[{'level':1,'label':'Incantesimi'}]}], 'subclasses':[{'name':'Cantore della Lama','parent':'Mago','source':src,'id':'scag','variant':'scag_2015_original','progression':[{'level':2,'label':'Canto della Lama'},{'level':6,'label':'Attacco Extra'}]},{'name':'Canto della Lama','parent':'Mago','source':src,'id':'tasha','progression':[{'level':2,'label':'Melodia della Lama'},{'level':6,'label':'Attacco Extra'}]}], 'weapons':[], 'spells':[], 'baseSpells':[], 'baseSpellAccess':[], 'featureInventory':[], 'featInventory':[]}
catalog['classes'].append({'name':'Druido','source':src,'progression':[{'level':2,'label':'Forma Selvatica'}]})
catalog['subclasses'].append({'name':'Circolo delle Stelle','parent':'Druido','source':src,'id':'stars','progression':[{'level':2,'label':'Forma Siderale'},{'level':6,'label':'Profezia Cosmica'}]})
wild_source={'edition':'2014','title':'Fixture locale','page':66}
wild_bite={'id':'1','name':'Morso','mode':'melee','attackBonus':6,'range':1.5,'longRange':None,'count':1,'sides':8,'fixed':4,'damageType':'perforante','weapon':True,'strengthBased':True,'manualRider':False}
wild_catalog={'edition':'2014','rules':{'source':wild_source,'uses':2,'limits':[{'level':2,'maxCr':.25,'flight':False,'swim':False},{'level':4,'maxCr':.5,'flight':False,'swim':True},{'level':8,'maxCr':1,'flight':True,'swim':True}],'moon':{'source':wild_source,'combatSource':wild_source,'initialMax':1,'scalingFrom':6,'divisor':3}},'records':[{'id':'fixture-wolf','name':'Lupo dimostrativo','cr':.25,'crLabel':'1/4','hp':11,'ac':13,'flight':False,'swim':False,'speed':'12 m','scores':{'for':12,'des':15,'cos':12,'int':3,'sag':12,'car':6},'source':wild_source,'combatTraits':{'packTactics':False,'acuteSenses':[]},'attackProfiles':{'attacks':[wild_bite],'multiattack':None}}]}
def serve(route):
 req=route.request; u=urlparse(req.url); path=u.path; method=req.method
 if u.scheme in ('data','blob'):return route.continue_()
 if f'{u.scheme}://{u.netloc}'!=origin:return route.abort()
 if path.startswith('/api/'):
  status=200; data={}
  if path=='/api/auth/me':data={'user_id':'fixture-user','name':'Fixture locale','email':'fixture@example.invalid','is_premium':True,'credits':0}
  elif path=='/api/library/class-play-catalog':data=catalog
  elif path=='/api/library/wild-shape-options':data=wild_catalog
  elif path=='/api/cards' and method=='GET' and 'Armatura Ombre' in card.get('name',''):data=[{'id':'fixture-heavy','name':'Armatura di piastre','type':'armor','attributes':{'categoria_armatura':'pesante','classe_armatura':'18'}}]
  elif path=='/api/cards' and method=='POST':
   card.update(req.post_data_json); card.update({'id':'fixture-card','version':1,'created_at':'2026-12-31T00:00:00Z','updated_at':'2026-12-31T00:00:00Z','user_id':'fixture-user'});writes.append(('POST',path));data=card
  elif path=='/api/cards/fixture-v96-magic-sword' and method=='GET':data={'id':'fixture-v96-magic-sword','name':'Spada lunga','type':'item','attributes':{},'reference_ids':['fixture-v96-ref-sword']}
  elif path=='/api/library/fixture-v96-ref-sword' and method=='GET':data={'id':'fixture-v96-ref-sword','name':'Spada lunga magica fittizia','is_trusted':True,'reference_type':'item','attributes':{'tipo':'Arma (spada lunga)','rarita':'rara','senziente':False,'proprieta_e_effetti':{'bonus_attacco_danno':2}}}
  elif path=='/api/cards/fixture-shield' and method=='GET':data={'id':'fixture-shield','name':'Scudo','type':'armor','attributes':{'categoria_armatura':'scudo','classe_armatura':'+2 alla CA'}}
  elif path=='/api/cards/fixture-v105-dagger' and method=='GET':data={'id':'fixture-v105-dagger','name':'Pugnale','type':'weapon','attributes':{'categoria_arma':'semplice_mischia','danno':'1d4','tipo_danno':'perforante','proprieta':'Accurata, Lancio'}}
  elif path=='/api/cards/fixture-v118-crossbow' and method=='GET':data={'id':'fixture-v118-crossbow','name':'Balestra a Mano','type':'weapon','attributes':{'categoria_arma':'guerra_distanza','danno':'1d6','tipo_danno':'perforante','proprieta':'Munizioni, Leggera, Ricarica'}}
  elif path=='/api/cards/fixture-v116-medium' and method=='GET':data={'id':'fixture-v116-medium','name':'Mezza Armatura','type':'armor','attributes':{'categoria_armatura':'media','classe_armatura':'15 + modificatore di Des (max 2)','svantaggio_furtivita':True}}
  elif path=='/api/cards/fixture-heavy' and method=='GET':data={'id':'fixture-heavy','name':'Armatura di piastre','type':'armor','attributes':{'categoria_armatura':'pesante','classe_armatura':'18'}}
  elif path=='/api/cards/fixture-card/level-up-preview' and method=='GET':
   a=card['attributes'];is_wizard=a['classe']=='Mago' and str(a['livello'])=='2';assert is_wizard or a['classe']=='Barbaro' and str(a['livello'])=='19',a;data={'version':card['version'],'current':{},'next':{},'hit_die':'d6' if is_wizard else 'd12'}
  elif path=='/api/cards/fixture-card/manual-completion-preview' and method=='GET':data={'version':card['version'],'changes':[{'field':'velocita','before':'','after':'10,5 m'},{'field':'velocita_base_gioco','before':None,'after':{'version':1,'origin':'race','reference_id':'fixture-wood-elf'}}]}
  elif path=='/api/cards/fixture-card/manual-completion' and method=='POST':
   assert req.post_data_json['version']==card['version'];card['attributes'].update({'velocita':'10,5 m','velocita_base_gioco':{'version':1,'origin':'race','reference_id':'fixture-wood-elf'}});card['version']+=1;writes.append(('POST',path));data=card
  elif path=='/api/cards/fixture-card' and method=='GET':data=card
  elif path=='/api/cards/fixture-card' and method=='PUT':
   card.update(req.post_data_json);card['version']+=1;writes.append(('PUT',path));data=card
  elif path.endswith('/reference-updates'):data={'updates':[]}
  elif path=='/api/library/manuals':data={'manuals':[]}
  elif path=='/api/library':
   from urllib.parse import parse_qs
   q=parse_qs(u.query).get('q',[''])[0]
   records=[{'id':i,'name':n,'reference_type':t,'review_status':'verified','is_trusted':True} for i,n,t in [('fixture-elf','Elfo','race'),('fixture-wood-elf','Elfo Silvano','subrace')] if q.casefold() in n.casefold() and q]
   data={'items':records,'records':records,'total':len(records)}
  elif path in ('/api/library/fixture-elf/apply','/api/library/fixture-wood-elf/apply') and method=='POST':
   wood='wood' in path;i='fixture-wood-elf' if wood else 'fixture-elf';n='Elfo Silvano' if wood else 'Elfo'
   data={'reference_id':i,'name':n,'reference_type':'subrace' if wood else 'race','card_type':'race','attributes':{'velocita':'10,5 m' if wood else '9 m'},'movement_base_2014':True,'source_refs':[{'filename':'fixture.pdf','page':25 if wood else 23,'ruleset':'2014','source_status':'active'}],'rule_source':{'source_kind':'library','source_id':i},'description':'Riferimento sintetico'}
  elif path.startswith('/api/files/'):return route.abort()
  elif method!='GET':
   unknown.append((method,path));status=403;data={'detail':'Fixture: write blocked'}
  else:unknown.append((method,path));data=[]
  return route.fulfill(status=status,content_type='application/json',body=json.dumps(data))
 p=(build/path.lstrip('/')).resolve()
 if not p.is_relative_to(build.resolve()):return route.abort()
 if not p.is_file():p=build/'index.html'
 return route.fulfill(status=200,path=str(p),content_type=mimetypes.guess_type(p)[0] or 'application/octet-stream')
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
 context=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=2,has_touch=True,is_mobile=True,accept_downloads=True,service_workers='block')
 context.route('**/*',serve);context.add_init_script("localStorage.setItem('tf_token','local-fixture-token');")
 page=context.new_page();page.on('pageerror',lambda e: errors.append(str(e)));page.set_default_timeout(30000)
 T=page.get_by_test_id
 try:
  page.goto(origin+'/crea?type=character');T('name-field').fill('Collaudo locale · Ladro Mago')
  T('add-multiclass').click();T('multi-class-1').select_option('Mago');T('multi-level-0').select_option('3');T('multi-level-1').select_option('6')
  # The legacy option must not appear without a verified eligible race.
  assert T('multi-sub-1').locator('option[value="Cantore della Lama"]').count()==0
  T('attr-razza').fill('Mezzelfo');T('multi-sub-1').select_option('Cantore della Lama')
  for i,skill in enumerate(['Acrobazia','Atletica','Inganno','Furtività']):T(f'starting-startingSkills-{i}').select_option(skill)
  for key,val in {'des':'16','cos':'14','int':'18','for':'10','sag':'12','car':'12','punti_ferita':'55','classe_armatura':'13'}.items():T('attr-'+key).fill(val)
  T('desc-field').fill('Personaggio dimostrativo per verificare la stampa.');T('save-btn').click();page.wait_for_url('**/carta/fixture-card')
  assert card['attributes']['livelli_classi']==[{'classe':'Ladro','livello':3,'sottoclasse':''},{'classe':'Mago','livello':6,'sottoclasse':'Cantore della Lama'}],card.get('attributes')
  assert card['attributes']['pf_attuali']=='55' and card['attributes']['punti_ferita']=='55' and card['attributes']['bonus_competenza']==4 and len(card['attributes']['slot_incantesimi'])==3,card['attributes']; assert card['attributes']['tiri_salvezza']==['Destrezza','Intelligenza'] and card['attributes']['competenze']==['Acrobazia','Atletica','Inganno','Furtività'],card['attributes']; assert card['attributes']['cd_incantesimi']=='16' and card['attributes']['bonus_attacco_incantesimi']=='+8',card['attributes']; print('SAVED with CD',card['attributes']['cd_incantesimi'],card['attributes']['livelli_classi'],flush=True)
  T('share-btn').wait_for();page.screenshot(path=str(out/'detail.png'),full_page=True)
  for test_id,filename in [('share-btn','front.png'),('share-back-btn','back.png'),('pdf-btn','front-back.pdf'),('press-pdf-btn','press.pdf'),('sheet-btn','a4-duplex.pdf'),('character-sheet-pdf-btn','sheet.pdf')]:
   with page.expect_download(timeout=60000) as ev:T(test_id).click()
   ev.value.save_as(out/filename);print('DOWNLOAD',filename,(out/filename).stat().st_size,flush=True)
  for filename in ['front.png','back.png']:
   im=Image.open(out/filename);assert im.width>500 and im.height>700; print('PNG',filename,im.size,flush=True)
  T('character-sheet-btn').click();T('character-sheet').wait_for();T('character-play').wait_for();print('SHEET',page.url,flush=True)
  page.screenshot(path=str(out/'sheet-screen.png'),full_page=True)
  assert not errors,errors
  assert writes==[('POST','/api/cards')],writes
  page.goto(origin+'/crea?type=character');T('name-field').fill('Collaudo locale · Druido 1')
  for key,val in {'classe':'Druido','livello':'1','cos':'14','sag':'16','for':'10','des':'14','int':'10','car':'12'}.items():T('attr-'+key).fill(val)
  for i,skill in enumerate(['Arcano','Natura']):T(f'starting-startingSkills-{i}').select_option(skill)
  assert T('attr-punti_ferita').get_attribute('placeholder')=='10 (automatico)'
  T('save-btn').click();page.wait_for_url('**/carta/fixture-card')
  a=card['attributes'];assert a['punti_ferita']=='10' and a['pf_attuali']=='10' and a['dadi_vita']=='1d8' and a['bonus_competenza']=='+2' and a['cd_incantesimi']=='13' and a['slot_incantesimi']==[{'livello':1,'totale':2,'usati':0,'recupero':'lungo'}],a
  assert writes==[('POST','/api/cards'),('POST','/api/cards')],writes;assert not errors,errors
  print('INITIAL DRUID SAVED',a['punti_ferita'],a['dadi_vita'],a['bonus_competenza'],a['slot_incantesimi'],flush=True)
  page.goto(origin+'/crea?type=character');T('name-field').fill('Collaudo locale · Druido delle Stelle 6')
  for key,val in {'classe':'Druido','sottoclasse':'Circolo delle Stelle','livello':'6','cos':'14','sag':'18','for':'10','des':'14','int':'10','car':'12'}.items():T('attr-'+key).fill(val)
  for i,skill in enumerate(['Arcano','Natura']):T(f'starting-startingSkills-{i}').select_option(skill)
  T('fixed-starting-hp').click();T('save-btn').click();page.wait_for_url('**/carta/fixture-card')
  assert card['attributes']['punti_ferita']=='45',card['attributes']
  T('character-sheet-btn').click();T('character-sheet').wait_for();T('starry-open').click();T('starry-select-archer').click();T('starry-activate').click()
  for key,val in {'target':'Orco dimostrativo','distance':'18','ac':'14','first':'12'}.items():T('starry-attack-'+key).fill(val)
  T('starry-roll-0').fill('6');assert 'colpito' in T('starry-attack-outcome').inner_text();T('starry-attack-submit').click();assert '10 danni radiosi' in T('starry-last-attack').inner_text()
  page.screenshot(path=str(out/'starry-attack.png'),full_page=True)
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  assert saved.value.ok and card['attributes']['turno_gioco']['lastStarryArcher']['damage']==10,card['attributes'].get('turno_gioco');assert any(r['usati']==1 and 'Forma Selvatica' in r['nome'] for r in card['attributes']['risorse_gioco']),card['attributes'].get('risorse_gioco')
  assert writes==[('POST','/api/cards'),('POST','/api/cards'),('POST','/api/cards'),('PUT','/api/cards/fixture-card')],writes;assert not errors,errors
  print('STARRY SAVED',card['attributes']['turno_gioco']['lastStarryArcher'],flush=True)
  # A second use of the shared wild-shape pool powers an actual optional
  # Wild Companion, without a spell slot or an extra bonus action.
  familiar=T("wild-companion");familiar.get_by_role("checkbox",name="Regola opzionale di Tasha concordata per la campagna").check()
  familiar.get_by_label("Nome del famiglio").fill("Nox")
  familiar.locator("select").first.select_option("Gufo")
  familiar.get_by_label("Distanza in metri (0–3)").fill("3")
  familiar.get_by_role("checkbox",name="Spazio libero per il famiglio").check()
  familiar.get_by_role("button",name="EVOCA FAMIGLIO",exact=True).click()
  assert "Folletto" in familiar.inner_text() and "Forma Selvatica 0/2" in familiar.inner_text()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['compagno_selvatico_gioco']['name']=='Nox' and a['compagno_selvatico_gioco']['remaining']==1800 and a['turno_gioco']['action'],a
  assert any(r['usati']==2 and 'Forma Selvatica' in r['nome'] for r in a['risorse_gioco']),a['risorse_gioco']
  print('WILD COMPANION SAVED',a['compagno_selvatico_gioco'],flush=True)
  # Load a synthetic existing Fighter character which has just gained its
  # next class level. The advancement grant is independently tested in Jest.
  catalog['classes'].append({'name':'Guerriero','source':src,'progression':[{'level':5,'label':'Attacco Extra'}]})
  catalog['subclasses'].append({'name':'Cavaliere Runico','parent':'Guerriero','source':src,'id':'rune','progression':[{'level':3,'label':'Intagliatore di Rune'},{'level':7,'label':'Scudo Runico'}]})
  card['name']='Collaudo locale · Cavaliere Runico'
  card['attributes']={'classe':'Guerriero','sottoclasse':'Cavaliere Runico','livello':7,'regolamento':'2014','for':16,'des':12,'cos':14,'int':12,'sag':10,'car':10,'punti_ferita':'53','pf_attuali':'45','classe_armatura':'16','dadi_vita':'7d10','bonus_competenza':'+3','equipaggiamento':['Mazza','Anello'],'runa_sostituzione_livello':7,'rune_gioco':{'version':1,'learned':['cloud','fire'],'inscribed':[{'key':'cloud','item':'Mazza'},{'key':'fire','item':'Anello'}],'used':{},'active':{},'giant':None,'giantUses':0,'shieldUses':0,'effects':[],'growth':None}}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  rune=T('rune-knight');rune.get_by_text("Sostituisci una runa al nuovo livello",exact=True).click()
  swap=rune.get_by_text("Sostituisci una runa al nuovo livello",exact=True).locator("..");swap.locator("select").nth(0).select_option("cloud");swap.locator("select").nth(1).select_option("hill")
  rune.get_by_role("button",name="SOSTITUISCI RUNA").click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['runa_sostituzione_livello'] is None and a['rune_gioco']['learned']==['hill','fire'] and a['rune_gioco']['retired']==['cloud'] and a['rune_gioco']['inscribed'][0]['key']=='cloud',a
  assert not errors,errors
  print('RUNE REPLACEMENT SAVED',a['rune_gioco'],flush=True)
  # A separate synthetic Barbarian proves optional training and actual
  # movement are both saved with the normal Rage bonus action.
  catalog['classes'].append({'name':'Barbaro','source':src,'progression':[{'level':1,'label':'Ira'}]})
  catalog['subclasses'].append({'name':'Cammino del Berserker','parent':'Barbaro','source':src,'id':'berserker','progression':[{'level':3,'label':'Frenesia'}]})
  card['name']='Collaudo locale · Barbaro 7'
  card['attributes']={'classe':'Barbaro','sottoclasse':'Cammino del Berserker','livello':7,'regolamento':'2014','for':16,'des':12,'cos':14,'int':12,'sag':10,'car':10,'punti_ferita':'63','pf_attuali':'52','classe_armatura':'14','dadi_vita':'7d12','bonus_competenza':'+3','velocita':'12 m','competenze':['Atletica'],'equipaggiamento':['Mazza']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  optional=T('optional-barbarian');optional.locator('select').select_option('Natura');optional.get_by_role('button',name='APPRENDI COMPETENZA').click()
  optional.get_by_role('checkbox',name='Regola opzionale concordata per la campagna').check()
  T('class-open-rage').click();T('class-feature-rage').locator('input[type=number]').fill('4');T('class-use-rage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['competenze']==['Atletica','Natura'] and a['conoscenza_primordiale_gioco']==[{'level':3,'skill':'Natura'}] and a['turno_gioco']['instinctivePounce']['meters']==4 and a['turno_gioco']['bonus'] and not a['turno_gioco']['action'],a
  assert not errors,errors
  print('BARBARIAN OPTIONAL SAVED',a['conoscenza_primordiale_gioco'],a['turno_gioco']['instinctivePounce'],flush=True)
  # A real combat registration followed by the optional radiant rider;
  # the normal Divine Strike is not also available.
  catalog['classes'].append({'name':'Chierico','source':src,'progression':[{'level':1,'label':'Incantesimi'}]})
  catalog['subclasses'].append({'name':'Dominio della Vita','parent':'Chierico','source':src,'id':'life','progression':[{'level':8,'label':'Colpo Divino'}]})
  catalog['weapons'].append({'name':'Mazza','id':'fixture-mace','source':src,'category':'semplice_mischia'})
  card['name']='Collaudo locale · Chierico 8'
  card['attributes']={'classe':'Chierico','sottoclasse':'Dominio della Vita','livello':8,'regolamento':'2014','for':16,'des':12,'cos':14,'int':12,'sag':18,'car':10,'punti_ferita':'58','pf_attuali':'45','classe_armatura':'16','dadi_vita':'8d8','bonus_competenza':'+3','equipaggiamento':['Mazza']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  blessed=T('blessed-strikes');blessed.get_by_role('button',name='SCEGLI COLPI BENEDETTI').click()
  combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click()
  combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-mace')
  combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit')
  combat.get_by_role('button',name='REGISTRA ESITO').click()
  blessed.locator('select').select_option('weapon:0')
  blessed.get_by_label('Creatura danneggiata').fill('Orco dimostrativo')
  blessed.get_by_label('Danni effettivamente subiti dalla creatura').fill('5')
  blessed.get_by_label('Dado radioso (d8)').fill('4')
  blessed.get_by_role('button',name='REGISTRA COLPO BENEDETTO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['colpi_benedetti_gioco'] and a['turno_gioco']['lastBlessedStrike']['damage']==4 and a['turno_gioco']['lastBlessedStrike']['target']=='Orco dimostrativo' and not a['turno_gioco']['attacks'][0].get('clericDivineStrike'),a
  assert not errors,errors
  print('BLESSED STRIKES SAVED',a['turno_gioco']['lastBlessedStrike'],flush=True)
  # A real multiclass Bard/Rogue grants expertise from the selected class,
  # then advances only the Bard and replaces that origin's grant.
  catalog['classes'].append({'name':'Bardo','source':src,'progression':[{'level':3,'label':'Collegio Bardico'},{'level':4,'label':'Aumento di caratteristica'}]})
  catalog['subclasses'].append({'name':'Collegio della Sapienza','parent':'Bardo','source':src,'id':'lore','progression':[{'level':3,'label':'Competenze Bonus'}]})
  card['name']='Collaudo locale · Bardo Ladro'
  card['attributes']={'classe':'Bardo','sottoclasse':'Collegio della Sapienza','livello':5,'livelli_classi':[{'classe':'Bardo','livello':3,'sottoclasse':'Collegio della Sapienza'},{'classe':'Ladro','livello':2,'sottoclasse':''}],'regolamento':'2014','for':12,'des':16,'cos':14,'int':12,'sag':10,'car':16,'punti_ferita':'38','pf_attuali':'34','classe_armatura':'14','dadi_vita':'3d8 + 2d8','bonus_competenza':'+3','competenze':['Persuasione','Furtività','Arcano'],'maestria_abilita':['furtivita'],'maestria_origini':{'furtivita':'rogue'}}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click()
  page.locator('summary').filter(has_text=re.compile(r'^Maestria ·')).click()
  page.get_by_label('Competenza per la Maestria').select_option('Persuasione')
  page.locator('label').filter(has_text=re.compile(r'^Classe che concede la Maestria')).locator('select').select_option('bard')
  page.get_by_role('button',name='APPRENDI MAESTRIA').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  assert saved.value.ok and card['attributes']['maestria_origini']=={'furtivita':'rogue','persuasione':'bard'},card['attributes']
  T('open-level-up').click();T('multiclass-level-choice').select_option('Bardo');T('ability-advance-mode').select_option('scores');T('ability-advance-first').select_option('car');T('ability-advance-second').select_option('car')
  page.locator('summary').filter(has_text=re.compile(r'^Versatilità Bardica .*Maestria$')).click()
  assert T('bard-expertise-from').locator('option[value="furtivita"]').count()==0
  T('bard-expertise-from').select_option('persuasione');T('bard-expertise-to').select_option('Arcano')
  T('review-multi-level').click();assert 'Maestria di Bardo sostituita: persuasione → Arcano' in page.locator('body').inner_text()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['maestria_abilita']==['furtivita','arcano'] and a['maestria_origini']=={'furtivita':'rogue','arcano':'bard'} and [r['livello'] for r in a['livelli_classi']]==[4,2],a
  print('BARD EXPERTISE SAVED',a['maestria_origini'],a['livelli_classi'],flush=True)
  # A separate Rogue uses the optional bonus action, registers a real weapon
  # attack with automatic advantage, and keeps zero speed until next turn.
  catalog['subclasses'].append({'name':'Furfante','parent':'Ladro','source':src,'id':'thief','progression':[{'level':3,'label':'Mani Veloci'}]})
  catalog['weapons'].append({'name':'Stocco','id':'fixture-rapier','source':src,'category':'guerra_mischia','finesse':True,'properties':'Accurata'})
  card['name']='Collaudo locale · Ladro 3'
  card['attributes']={'classe':'Ladro','sottoclasse':'Furfante','livello':3,'regolamento':'2014','for':12,'des':16,'cos':14,'int':12,'sag':10,'car':10,'punti_ferita':'25','pf_attuali':'25','classe_armatura':'14','dadi_vita':'3d8','bonus_competenza':'+2','velocita':'9 m','equipaggiamento':['Stocco']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  aim=T('steady-aim');aim.get_by_role('checkbox',name='Privilegio opzionale concordato per la campagna').check()
  aim.get_by_label('Metri già percorsi in questo turno').fill('0');aim.get_by_role('button',name='MIRA FERMA (AZIONE BONUS)').click()
  combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click()
  combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-rapier')
  combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit')
  combat.get_by_role('button',name='REGISTRA ESITO').click()
  assert 'Velocità 0' in aim.inner_text() and 'Vantaggio utilizzato' in aim.inner_text()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['steadyAim']['pending'] is False and a['turno_gioco']['bonus'] and a['turno_gioco']['attacks'][0]['roll']=='advantage',a
  print('STEADY AIM SAVED',a['turno_gioco']['steadyAim'],a['turno_gioco']['attacks'][0]['roll'],flush=True)
  # Ninth synthetic character: real recipient spends the granted die on
  # one actual spell target without a second Bard resource or action.
  catalog['baseSpells'].append({'id':'fixture-heal','name':'Cura Ferite','source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'Istantanea'}})
  card['name']='Collaudo locale · Bardo 4'
  card['attributes']={'classe':'Bardo','sottoclasse':'Collegio della Sapienza','livello':4,'regolamento':'2014','for':12,'des':16,'cos':14,'int':12,'sag':10,'car':16,'punti_ferita':'31','pf_attuali':'31','classe_armatura':'14','dadi_vita':'4d8','bonus_competenza':'+2','equipaggiamento':['Stocco']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  bard=T('bard-inspiration');bard.get_by_role('checkbox',name=re.compile('Ispirazione Magica')).check()
  bard.get_by_text('Concedi d6 a un’altra creatura per 10 minuti',exact=True).click()
  bard.get_by_label('Destinatario',exact=True).fill('Mago dimostrativo')
  bard.get_by_label('Distanza (m)',exact=True).fill('12')
  for label in ('Può sentirmi','Creatura diversa da me','Non possiede già un dado di Ispirazione'):bard.get_by_role('checkbox',name=label).check()
  bard.get_by_role('button',name='CONCEDI ISPIRAZIONE').click()
  bard.get_by_text('Registra il dado utilizzato dal destinatario',exact=True).click()
  bard.locator('label').filter(has_text=re.compile(r'^Destinatario')).locator('select').select_option('Mago dimostrativo')
  bard.get_by_label('Tipo di utilizzo').select_option('spell-heal')
  bard.get_by_label('Dado effettivo d6').fill('4')
  bard.get_by_label('PF ripristinati prima del dado').fill('8')
  bard.get_by_label('Incantesimo verificato').select_option('fixture-heal')
  bard.get_by_label('Creatura bersaglio dell’incantesimo').fill('Guerriero dimostrativo')
  bard.get_by_role('button',name='REGISTRA UTILIZZO').click()
  assert '8 + 4 = 12' in bard.inner_text() and '2/3' in bard.inner_text()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['ispirazione_magica_gioco'] and a['ispirazione_bardica_gioco']['grants']==[] and a['ispirazione_bardica_gioco']['last']['total']==12 and a['ispirazione_bardica_gioco']['last']['spellTarget']=='Guerriero dimostrativo' and a['turno_gioco']['bonus'] and not a['turno_gioco']['action'],a
  print('MAGIC INSPIRATION SAVED',a['ispirazione_bardica_gioco']['last'],flush=True)
  # A separate Wizard/Cleric changes only the Wizard cantrip after the
  # confirmed long rest and actual spellbook consultation.
  for rid,name,classes in [('formula-hand','Mano Magica',['wizard']),('formula-ray','Raggio di Gelo',['wizard']),('formula-guidance','Guida',['cleric'])]:
   catalog['baseSpells'].append({'id':'reference:'+rid,'reference_ids':[rid],'name':name,'source':src,'attributes':{'livello':0,'tempo_lancio':'1 azione','durata':'Istantanea'}})
   catalog['baseSpellAccess'].append({'name':name,'spellLevel':0,'classes':classes})
  card['name']='Collaudo locale · Mago e Chierico'
  card['attributes']={'classe':'Mago','sottoclasse':'','livello':4,'livelli_classi':[{'classe':'Mago','livello':3,'sottoclasse':''},{'classe':'Chierico','livello':1,'sottoclasse':'Dominio della Vita'}],'regolamento':'2014','for':12,'des':16,'cos':14,'int':16,'sag':14,'car':10,'punti_ferita':'28','pf_attuali':'21','classe_armatura':'14','dadi_vita':'3d6 + 1d8','bonus_competenza':'+2','incantesimi':[{'nome':'Mano Magica','reference_id':'formula-hand','classe_incantatrice':'wizard','livello_incantesimo':0},{'nome':'Guida','reference_id':'formula-guidance','classe_incantatrice':'cleric','livello_incantesimo':0}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  T('play-tab-rest').click()
  page.get_by_role('checkbox',name=re.compile('Formule dei Trucchetti')).check()
  T('play-long-rest').click()
  formula=T('wizard-cantrip-formula');formula.get_by_label('Trucchetto da sostituire').select_option('0')
  assert formula.get_by_label('Trucchetto da sostituire').locator('option[value="1"]').count()==0
  formula.get_by_label('Nuovo trucchetto da Mago').select_option('formula-ray')
  formula.get_by_role('checkbox',name='Ho consultato il mio libro degli incantesimi dopo il riposo').check()
  page.get_by_role('button',name='CONFERMA RIPOSO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='28' and a['incantesimi'][0]['nome']=='Raggio di Gelo' and a['incantesimi'][0]['classe_incantatrice']=='wizard' and a['incantesimi'][1]['nome']=='Guida' and a['incantesimi'][1]['classe_incantatrice']=='cleric',a
  print('WIZARD FORMULA SAVED',a['incantesimi'],flush=True)
  # The eleventh synthetic card proves a real Scribes bonus action quill,
  # unprepared book ritual cast in the same round, no slot and one use.
  catalog['subclasses'].append({'name':'Ordine degli Scribi','parent':'Mago','source':src,'id':'scribes','progression':[{'level':2,'label':'Calamo Incantato; Libro degli Incantesimi Risvegliato'}]})
  catalog['baseSpells'].append({'id':'reference:scribe-detect','type':'spell','referenceOnly':True,'reference_ids':['scribe-detect'],'name':'Individuazione del Magico','source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'10 minuti','concentrazione':'Sì','rituale':True,'scuola':'Divinazione'}})
  catalog['baseSpellAccess'].append({'name':'Individuazione del Magico','spellLevel':1,'classes':['wizard'],'coreIndexed':True})
  card['name']='Collaudo locale · Ordine degli Scribi'
  card['attributes']={'classe':'Mago','sottoclasse':'Ordine degli Scribi','livello':3,'regolamento':'2014','for':10,'des':14,'cos':14,'int':16,'sag':12,'car':10,'punti_ferita':'20','pf_attuali':'20','classe_armatura':'12','dadi_vita':'3d6','bonus_competenza':'+2','incantesimi':[{'nome':'Individuazione del Magico','reference_id':'scribe-detect','classe_incantatrice':'wizard','livello_incantesimo':1,'preparato':False,'origine_libro':'livello'}],'slot_incantesimi':[{'livello':1,'totale':4,'usati':4,'recupero':'lungo'},{'livello':2,'totale':2,'usati':2,'recupero':'lungo'}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  scribes=T('scribes-panel');scribes.get_by_role('checkbox',name='Ho una mano libera').check()
  scribes.get_by_role('button',name=re.compile('CREA CALAMO')).click()
  T('play-tab-spells').click()
  living=T('living-cards');living.get_by_role('button',name='Individuazione del Magico',exact=False).first.click()
  living.get_by_role('checkbox',name='Impugno il mio Libro degli Incantesimi Risvegliato').check()
  living.get_by_role('button',name='LANCIA RITUALE ACCELERATO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['scribi_gioco']['quill'] and a['scribi_gioco']['ritualUsed'] and a['turno_gioco']['round']==1 and a['turno_gioco']['bonus'] and a['turno_gioco']['action'] and not a['turno_gioco']['slotSpell'] and [r['usati'] for r in a['slot_incantesimi']]==[4,2] and a['effetti_attivi'][0]['name']=='Individuazione del Magico',a
  print('SCRIBES RITUAL SAVED',a['scribi_gioco'],flush=True)
  # Twelfth fixture checks Scribes higher-level scroll, Mind spell, and
  # Communion's actual damage panel with a lost-spell record persisted.
  for rid,name,level,extra in [('scribe-fire','Mani Brucianti',1,{'danno_dadi_verificati':{'count':3,'sides':6,'up':1,'fixed':0,'mode':'save','saveSuccess':'half'},'tipi_danno':['fuoco']}),('scribe-mirror','Immagine Speculare',2,{})]:
   catalog['baseSpells'].append({'id':'reference:'+rid,'type':'spell','referenceOnly':True,'reference_ids':[rid],'name':name,'source':src,'attributes':{'livello':level,'tempo_lancio':'1 azione','durata':'Istantanea','concentrazione':'No',**extra}})
   catalog['baseSpellAccess'].append({'name':name,'spellLevel':level,'classes':['wizard'],'coreIndexed':True})
  card['name']='Collaudo locale · Scribi 14'
  card['attributes']={'classe':'Mago','sottoclasse':'Ordine degli Scribi','livello':14,'regolamento':'2014','for':10,'des':14,'cos':14,'int':20,'sag':12,'car':10,'punti_ferita':'70','pf_attuali':'70','classe_armatura':'12','dadi_vita':'14d6','bonus_competenza':'+5','scribi_gioco':{'version':1,'quill':True,'ritualUsed':False},'incantesimi':[{'nome':'Individuazione del Magico','reference_id':'scribe-detect','classe_incantatrice':'wizard','livello_incantesimo':1,'preparato':True,'origine_libro':'livello'},{'nome':'Mani Brucianti','reference_id':'scribe-fire','classe_incantatrice':'wizard','livello_incantesimo':1,'preparato':False,'origine_libro':'livello'},{'nome':'Immagine Speculare','reference_id':'scribe-mirror','classe_incantatrice':'wizard','livello_incantesimo':2,'preparato':False,'origine_libro':'livello'}],'slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'},{'livello':2,'totale':3,'usati':0,'recupero':'lungo'}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  T('play-tab-rest').click();T('play-long-rest').click()
  scroll=T('scribe-scroll-rest')
  scroll.get_by_label('Incantesimo da trascrivere').select_option('reference:scribe-fire')
  scroll.get_by_role('checkbox',name='Ho carta o pergamena vuota').check()
  scroll.get_by_role('checkbox',name='Uso il Calamo Incantato').check()
  scroll.get_by_label('Distanza del libro (m)').fill('1')
  page.get_by_role('button',name='CONFERMA RIPOSO').click()
  T('play-tab-spells').click();living=T('living-cards')
  living.get_by_role('button',name='Mani Brucianti',exact=False).first.click()
  assert 'Pergamena dello Scrivano · livello 2' in living.inner_text()
  living.get_by_role('button',name='LEGGI PERGAMENA DELLO SCRIVANO').click()
  T('play-tab-combat').click();T('turn-next-round').click()
  mind=T('scribes-mind');mind.locator('summary').click()
  mind.get_by_label('Distanza dello spazio libero (m)').fill('12')
  mind.get_by_role('checkbox',name='Ho il libro con me').check();mind.get_by_role('checkbox',name='Spazio libero',exact=True).check()
  mind.get_by_role('button',name=re.compile('MANIFESTA MENTE')).click()
  T('play-tab-spells').click();living=T('living-cards')
  living.get_by_role('button',name='GRIMORIO',exact=True).click()
  living.get_by_role('button',name='Individuazione del Magico',exact=False).first.click()
  mindcast=T('scribes-mind-cast');mindcast.get_by_role('checkbox',name='Lancia come Mago dallo spazio della Mente Manifesta').check()
  mindcast.get_by_role('checkbox',name=re.compile('Il bersaglio è valido')).check()
  living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  T('play-tab-combat').click();T('play-amount').fill('20');T('play-damage').click()
  T('damage-type').select_option('Fuoco');T('damage-reaction').select_option('scribes-communion')
  communion=T('scribes-communion');communion.get_by_label('Totale 3d6').fill('3')
  communion.get_by_label('Numero di riposi lunghi · d6').fill('2')
  communion.get_by_role('checkbox',name=re.compile('Individuazione del Magico')).check()
  communion.get_by_role('checkbox',name=re.compile('Immagine Speculare')).check()
  assert '0 danni effettivi' in T('resolved-damage').inner_text()
  T('apply-resolved-damage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='70' and a['scribi_gioco']['scroll'] is None and a['scribi_gioco']['mind'] is None and a['scribi_gioco']['originUses']==1 and a['scribi_gioco']['communionUsed'] and a['scribi_gioco']['lastCommunion']['prevented']==20 and len(a['scribi_gioco']['lost'])==2 and a['slot_incantesimi'][0]['usati']==1,a
  print('SCRIBES MIND SCROLL COMMUNION SAVED',a['scribi_gioco'],flush=True)
  # Thirteenth synthetic character: real attack action from echo and
  # Incarnazione Scatenata, followed by reaction redirection and temporary HP.
  catalog['subclasses'].append({'name':'Cavaliere dell’Eco','parent':'Guerriero','source':src,'id':'echo','progression':[{'level':3,'label':'Manifestare Eco; Incarnazione Scatenata'},{'level':7,'label':'Avatar dell’Eco'},{'level':10,'label':'Martire d’Ombra'},{'level':15,'label':'Recuperare Potenziale'}]})
  card['name']='Collaudo locale · Cavaliere dell’Eco 15'
  card['attributes']={'classe':'Guerriero','sottoclasse':'Cavaliere dell’Eco','livello':15,'regolamento':'2014','for':18,'des':12,'cos':14,'int':12,'sag':10,'car':10,'punti_ferita':'100','pf_attuali':'100','pf_temporanei':'0','classe_armatura':'16','dadi_vita':'15d10','bonus_competenza':'+5','equipaggiamento':['Mazza']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  echo=T('echo-knight-panel');echo.get_by_text('Manifestare Eco',exact=True).click()
  echo.get_by_label('Distanza spazio libero (m)').fill('3')
  echo.get_by_role('checkbox',name='Lo spazio è visibile').check()
  echo.get_by_role('checkbox',name='Spazio di arrivo non occupato').check()
  echo.get_by_role('button',name='MANIFESTA ECO · AZIONE BONUS').click()
  combat=T('combat-attack-panel')
  def echo_hit(extra=False):
   combat.get_by_role('button',name='INCARNAZIONE SCATENATA · ATTACCO AGGIUNTIVO' if extra else re.compile(r'^ATTACCA \(\d+\)$')).click()
   combat.get_by_label('Origine dell’attacco').select_option('1')
   combat.get_by_label('Bersaglio dall’Eco',exact=True).fill('Orco dimostrativo')
   combat.get_by_label('Distanza effettiva del bersaglio dall’Eco (m)').fill('1.5')
   combat.get_by_role('checkbox',name='Bersaglio valido dallo spazio dell’Eco').check()
   combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-mace')
   combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit')
   combat.get_by_role('button',name='REGISTRA ESITO').click()
  echo_hit();echo_hit(True)
  assert '1/2' in echo.inner_text()
  assert combat.get_by_role('button',name='ATTACCA (2)',exact=True).is_visible()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['eco_gioco']['unleashUsed']==1 and len(a['turno_gioco']['attacks'])==2 and a['turno_gioco']['attacks'][0]['echoOrigin']==1 and a['turno_gioco']['attacks'][1]['echoExtra'],a
  T('turn-next-round').click()
  echo.locator('label').filter(has_text=re.compile(r'^Evento')).locator('select').select_option('martyr')
  echo.get_by_label('Creatura protetta').fill('Alleato dimostrativo')
  for check in ('Un’altra creatura è il bersaglio','Il tiro per colpire non è ancora stato effettuato','Vedo la creatura','Spazio di arrivo libero'):echo.get_by_role('checkbox',name=check).check()
  echo.get_by_label('Distanza dello spazio dalla creatura (m)').fill('1.5')
  echo.get_by_label('Nuova distanza dell’Eco dal Guerriero (m)').fill('6')
  echo.get_by_role('button',name='INTERCETTA · REAZIONE').click()
  echo.locator('label').filter(has_text=re.compile(r'^Evento')).locator('select').select_option('damage')
  echo.get_by_label('Danni effettivi subiti dall’Eco').fill('1')
  echo.get_by_role('checkbox',name=re.compile('Recuperare Potenziale')).check()
  echo.get_by_label('Primo d6').fill('3');echo.get_by_label('Secondo d6').fill('4')
  echo.get_by_role('button',name='REGISTRA DISTRUZIONE DA DANNO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_temporanei']=='9' and a['eco_gioco']['echoes']==[] and a['eco_gioco']['martyrUsed'] and a['eco_gioco']['reclaimUsed']==1 and a['turno_gioco']['reaction'],a
  assert not errors,errors
  print('ECHO KNIGHT SAVED',a['eco_gioco'],flush=True)
  # Fourteenth synthetic character: real Chronurgy reaction and stasis,
  # separate slot-to-bead path, no spell effect until an ally releases it.
  catalog['subclasses'].append({'name':'Magia della Cronurgia','parent':'Mago','source':src,'id':'chronurgy','progression':[{'level':2,'label':'Deviazione Cronale; Consapevolezza Temporale'},{'level':6,'label':'Stasi Momentanea'},{'level':10,'label':'Sospensione Arcana'},{'level':14,'label':'Futuro Convergente'}]})
  card['name']='Collaudo locale · Cronurgia 14'
  card['attributes']={'classe':'Mago','sottoclasse':'Magia della Cronurgia','livello':14,'regolamento':'2014','for':10,'des':14,'cos':14,'int':18,'sag':12,'car':10,'punti_ferita':'70','pf_attuali':'70','classe_armatura':'12','dadi_vita':'14d6','bonus_competenza':'+5','incantesimi':[{'nome':'Individuazione del Magico','reference_id':'scribe-detect','classe_incantatrice':'wizard','livello_incantesimo':1,'preparato':True}],'slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  chrono=T('chronurgy-panel')
  chrono.get_by_label('Tipo di tiro').select_option('attack')
  chrono.get_by_label('Creatura che ha effettuato il tiro').fill('Orco dimostrativo')
  chrono.get_by_role('checkbox',name='Creatura visibile').check()
  chrono.get_by_label('Distanza (m)',exact=True).fill('6')
  chrono.get_by_label('d20 effettivo originale').fill('18')
  chrono.get_by_label('Modificatore complessivo del tiro').fill('4')
  chrono.get_by_label('CD / CA effettiva').fill('15')
  chrono.get_by_role('checkbox',name='L’esito del tiro originale è già noto').check()
  chrono.get_by_label('Nuovo d20 effettivo').fill('1')
  chrono.get_by_role('button',name='DEVIAZIONE CRONALE · REAZIONE').click()
  chrono.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('stasis')
  chrono.get_by_label('Creatura bersaglio').fill('Orco dimostrativo')
  chrono.get_by_role('checkbox',name='Creatura visibile').check()
  chrono.get_by_label('Distanza (m)',exact=True).fill('12')
  chrono.get_by_label('Totale TS Costituzione').fill('10')
  chrono.get_by_role('button',name='STASI MOMENTANEA · AZIONE').click()
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards')
  living.get_by_role('button',name='Individuazione del Magico',exact=False).first.click()
  bead=T('chronurgy-bead-cast')
  bead.get_by_role('checkbox',name='Componenti effettive disponibili').check()
  bead.get_by_role('button',name='CONDENSA NELLA PERLA').click()
  T('play-tab-combat').click()
  chrono=T('chronurgy-panel')
  chrono.get_by_label('Creatura che impugna la perla').fill('Alleato dimostrativo')
  chrono.get_by_role('checkbox',name='La creatura impugna la perla').check()
  chrono.get_by_role('checkbox',name='La creatura usa la propria azione').check()
  chrono.get_by_role('button',name='REGISTRA RILASCIO DELLA PERLA').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['cronurgia_gioco']['shiftUsed']==1 and a['cronurgia_gioco']['stasisUsed']==1 and a['cronurgia_gioco']['bead'] is None and a['cronurgia_gioco']['lastBead']['caster']=='Alleato dimostrativo' and a['slot_incantesimi'][0]['usati']==1 and not a.get('effetti_attivi'),a
  assert not errors,errors
  print('CHRONURGY SAVED',a['cronurgia_gioco'],flush=True)
  # Fifteenth synthetic character: shared concentration and genuine target event.
  catalog['subclasses'].append({'name':'Magia della Graviturgia','parent':'Mago','source':src,'id':'gravity','progression':[{'level':2,'label':'Regolare Densità'},{'level':6,'label':'Pozzo Gravitazionale'},{'level':10,'label':'Attrazione Violenta'},{'level':14,'label':'Orizzonte degli Eventi'}]})
  card['name']='Collaudo locale · Graviturgia 14'
  card['attributes']={'classe':'Mago','sottoclasse':'Magia della Graviturgia','livello':14,'regolamento':'2014','for':10,'des':14,'cos':14,'int':18,'sag':12,'car':10,'punti_ferita':'70','pf_attuali':'70','classe_armatura':'12','dadi_vita':'14d6','bonus_competenza':'+5','velocita':'9 m','slot_incantesimi':[{'livello':3,'totale':2,'usati':0,'recupero':'lungo'}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  gravity=T('gravity-panel')
  gravity.get_by_role('checkbox',name='Bersaglio: me stesso').check()
  gravity.get_by_role('button',name='REGOLA DENSITÀ · AZIONE E CONCENTRAZIONE').click()
  assert 'Velocità +3 m' in gravity.inner_text()
  T('turn-next-round').click()
  gravity.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('horizon')
  gravity.get_by_role('button',name='ORIZZONTE DEGLI EVENTI · AZIONE E CONCENTRAZIONE').click()
  gravity.locator('label').filter(has_text=re.compile(r'^Creatura ostile$')).locator('input:not([type=checkbox])').fill('Orco dimostrativo')
  gravity.get_by_role('checkbox',name='Creatura ostile',exact=True).check()
  gravity.get_by_role('checkbox',name='È l’inizio del suo turno').check()
  gravity.get_by_label('Numero del turno della creatura').fill('1')
  gravity.get_by_label('Distanza (m)',exact=True).fill('8')
  gravity.get_by_label('Totale TS Forza').fill('12')
  gravity.get_by_label('Primo d10').fill('6');gravity.get_by_label('Secondo d10').fill('5')
  gravity.get_by_role('button',name='RISOLVI INIZIO TURNO').click()
  assert '11 danni forza' in gravity.inner_text()
  gravity.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('violent')
  gravity.locator('label').filter(has_text=re.compile(r'^Evento')).locator('select').select_option('fall')
  gravity.get_by_label('Creatura interessata').fill('Nemico dimostrativo')
  gravity.get_by_label('Distanza (m)',exact=True).fill('9')
  gravity.get_by_label('Danni base effettivi').fill('4')
  gravity.get_by_label('Primo d10').fill('5');gravity.get_by_label('Secondo d10').fill('6')
  gravity.get_by_role('button',name='ATTRAZIONE VIOLENTA · REAZIONE').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['graviturgo_gioco']['lastHorizon']['damage']==11 and a['graviturgo_gioco']['lastViolent']['total']==15 and a['turno_gioco']['action'] and a['turno_gioco']['reaction'] and len(a['effetti_attivi'])==1 and a['effetti_attivi'][0]['gravityFeature']['kind']=='horizon' and a['slot_incantesimi'][0]['usati']==0,a
  assert not errors,errors
  print('GRAVITY SAVED',a['graviturgo_gioco'],flush=True)
  # Sixteenth synthetic character: real Second Wind and Action Surge
  # trigger the allied benefits without consuming those Fighter resources twice.
  catalog['subclasses'].append({'name':'Cavaliere dei Draghi Purpurei','parent':'Guerriero','source':src,'id':'purple','progression':[{'level':3,'label':'Grido di Incoraggiamento'},{'level':7,'label':'Inviato Reale'},{'level':10,'label':'Ispirazione Impetuosa'},{'level':15,'label':'Baluardo'}]})
  card['name']='Collaudo locale · Draghi Purpurei 17'
  card['attributes']={'classe':'Guerriero','sottoclasse':'Cavaliere dei Draghi Purpurei','livello':17,'regolamento':'2014','for':18,'des':12,'cos':14,'int':12,'sag':10,'car':16,'punti_ferita':'100','pf_attuali':'50','classe_armatura':'16','dadi_vita':'17d10','bonus_competenza':'+6','competenze':['Persuasione'],'equipaggiamento':['Mazza']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  purple=T('purple-dragon-panel')
  purple.get_by_label('Competenza alternativa (Persuasione già posseduta)').select_option('Intuizione')
  purple.get_by_role('button',name='APPRENDI COMPETENZA').click()
  T('class-open-second-wind').click();T('class-feature-second-wind').locator('input[type=number]').fill('5')
  T('class-use-second-wind').click()
  purple.get_by_label('Alleato 1').fill('Alleato dimostrativo')
  purple.get_by_label('Distanza (m)',exact=True).fill('9')
  purple.get_by_role('checkbox',name='È un alleato').check();purple.get_by_role('checkbox',name='Mi vede o mi sente').check()
  purple.get_by_role('button',name='REGISTRA GRIDO').click()
  T('class-use-surge').click()
  purple.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('surge')
  purple.get_by_label('Alleato 1').fill('Alleato dimostrativo')
  purple.get_by_label('Distanza (m)',exact=True).fill('9')
  purple.get_by_role('checkbox',name='È un alleato').check();purple.get_by_role('checkbox',name='Mi vede o mi sente').check()
  purple.get_by_role('checkbox',name='Usa la propria reazione').check()
  purple.get_by_role('button',name='REGISTRA ATTACCHI DEGLI ALLEATI').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='72' and a['draghi_purpurei_gioco']['royal']=='Intuizione' and a['draghi_purpurei_gioco']['rally']['allies'][0]['healing']==17 and a['draghi_purpurei_gioco']['surge']['allies'][0]['reactionSpent'] and a['turno_gioco']['extraAction'],a
  print('PURPLE DRAGON SAVED',a['draghi_purpurei_gioco'],flush=True)
  # Seventeenth synthetic character: actual worn spiked armor, Rage and
  # Reckless grant; incoming hit records the retaliation without a reaction.
  catalog['subclasses'].append({'name':'Cammino della Furia Combattente','parent':'Barbaro','source':src,'id':'battlerager','progression':[{'level':3,'label':'Armatura della Furia Combattente'},{'level':6,'label':'Trasporto Irruento'},{'level':10,'label':'Carica della Furia Combattente'},{'level':14,'label':'Castigo Chiodato'}]})
  card['name']='Collaudo locale · Furia Combattente 14'
  card['attributes']={'classe':'Barbaro','sottoclasse':'Cammino della Furia Combattente','livello':14,'regolamento':'2014','razza':'Nano','for':18,'des':12,'cos':14,'int':12,'sag':10,'car':10,'punti_ferita':'100','pf_attuali':'100','pf_temporanei':'0','classe_armatura':'15','dadi_vita':'14d12','bonus_competenza':'+5','equipaggiamento':['Armatura Chiodata'],'equipaggiamento_attivo':{'armor':{'name':'Armatura Chiodata','type':'armor','card_id':'fixture-armor'}}}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  battlerager=T('battlerager-panel')
  assert 'indossata' in battlerager.inner_text()
  T('class-use-rage').click();T('class-use-reckless').click()
  assert 'PF temporanei di questo privilegio: 2' in battlerager.inner_text()
  T('play-amount').fill('6');T('play-damage').click()
  T('damage-kind').select_option('melee-hit');T('damage-type').select_option('Tagliente')
  page.get_by_label('Distanza effettiva dell’aggressore dagli spuntoni (m)').fill('1.5')
  page.get_by_label('Aggressore colpito dagli spuntoni').fill('Orco dimostrativo')
  assert 'Castigo Chiodato' in T('resolved-damage').inner_text()
  T('apply-resolved-damage').click();T('turn-next-round').click()
  battlerager.get_by_role('button',name='CARICA · SCATTO COME AZIONE BONUS').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['furia_combattente_gioco']['lastRetaliation']['damage']==3 and a['turno_gioco']['bonusDash'] and not a['turno_gioco']['reaction'],a
  assert not errors,errors
  print('BATTLERAGER SAVED',a['furia_combattente_gioco'],flush=True)
  # Eighteenth synthetic character: real attack reduces a creature to 0
  # and automatically grants temporary HP, then spends actual Ki for the touch.
  catalog['classes'].append({'name':'Monaco','source':src,'progression':[{'level':5,'label':'Attacco Extra'}]})
  catalog['subclasses'].append({'name':'Via della Lunga Morte','parent':'Monaco','source':src,'id':'longdeath','progression':[{'level':3,'label':'Tocco della Morte'},{'level':6,'label':'Ora del Mietitore'},{'level':11,'label':'Padronanza della Morte'},{'level':17,'label':'Tocco della Lunga Morte'}]})
  card['name']='Collaudo locale · Monaco Lunga Morte 17'
  card['attributes']={'classe':'Monaco','sottoclasse':'Via della Lunga Morte','livello':17,'regolamento':'2014','for':10,'des':16,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'100','pf_attuali':'100','pf_temporanei':'0','classe_armatura':'16','dadi_vita':'17d8','bonus_competenza':'+6'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click()
  combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('unarmed')
  combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit')
  combat.get_by_role('checkbox',name='L’attacco ha portato il bersaglio a 0 PF').check()
  combat.get_by_label('Creatura ridotta a 0 PF',exact=True).fill('Orco dimostrativo')
  combat.get_by_label('Distanza dal Monaco al momento del colpo (m)').fill('1.5')
  combat.get_by_role('button',name='REGISTRA ESITO').click()
  T('turn-next-round').click()
  longdeath=T('long-death-panel')
  longdeath.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('touch')
  longdeath.get_by_label('Creatura toccata').fill('Nemico dimostrativo')
  longdeath.get_by_label('Distanza (m)',exact=True).fill('1.5')
  longdeath.get_by_role('checkbox',name='Contatto effettivo').check()
  longdeath.get_by_label('Ki da spendere').fill('2')
  longdeath.get_by_label('TS Costituzione totale').fill('18')
  for i,v in enumerate(('5','6','7','3'),1):longdeath.get_by_label('d10 · dado '+str(i),exact=True).fill(v)
  longdeath.get_by_role('button',name='TOCCO DELLA LUNGA MORTE · AZIONE').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_temporanei']=='20' and a['lunga_morte_gioco']['lastDrop']['amount']==20 and a['lunga_morte_gioco']['lastTouch']['damage']==10 and a['lunga_morte_gioco']['lastTouch']['ki']==2 and a['turno_gioco']['action'],a
  assert any(r['usati']==2 and r['nome']=='Punti Ki' for r in a['risorse_gioco']),a['risorse_gioco']
  assert not errors,errors
  print('LONG DEATH SAVED',a['lunga_morte_gioco'],flush=True)
  # Nineteenth synthetic character: real Arcana grant choices, shared
  # channel abjuration and actual slot-funded ally healing with Spell Breaker.
  catalog['subclasses'].append({'name':'Dominio dell’Arcano','parent':'Chierico','source':src,'id':'arcana','progression':[{'level':1,'label':'Iniziato Arcano'},{'level':2,'label':'Incanalare Divinità: Abiurazione Arcana'},{'level':6,'label':'Spezzaincantesimi'},{'level':8,'label':'Incantesimi Potenti'},{'level':17,'label':'Maestria nell’Arcano'}]})
  for lvl,name in [(6,'Disintegrazione'),(7,'Teletrasporto'),(8,'Vuoto Mentale'),(9,'Desiderio')]:
   catalog['baseSpells'].append({'id':'reference:arcana-'+str(lvl),'reference_ids':['arcana-'+str(lvl)],'referenceOnly':True,'type':'spell','name':name,'source':src,'attributes':{'livello':lvl,'tempo_lancio':'1 azione','durata':'Istantanea'}})
   catalog['baseSpellAccess'].append({'name':name,'spellLevel':lvl,'classes':['wizard'],'coreIndexed':True})
  for sp in catalog['baseSpells']:
   if sp['id']=='fixture-heal':sp.update({'type':'spell','referenceOnly':True,'reference_ids':['fixture-heal']})
  catalog['baseSpellAccess'].append({'name':'Cura Ferite','spellLevel':1,'classes':['cleric'],'coreIndexed':True})
  card['name']='Collaudo locale · Dominio dell’Arcano 17'
  card['attributes']={'classe':'Chierico','sottoclasse':'Dominio dell’Arcano','livello':17,'regolamento':'2014','for':12,'des':12,'cos':14,'int':12,'sag':18,'car':10,'punti_ferita':'100','pf_attuali':'100','classe_armatura':'16','dadi_vita':'17d8','bonus_competenza':'+6','slot_incantesimi':[{'livello':2,'totale':3,'usati':0,'recupero':'lungo'}],'incantesimi':[{'nome':'Cura Ferite','reference_id':'fixture-heal','classe_incantatrice':'cleric','livello_incantesimo':1,'preparato':True}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  arcana=T('arcana-domain-panel')
  arcana.locator('label').filter(has_text=re.compile(r'^Trucchetto da Mago 1')).locator('select').select_option('reference:formula-hand')
  arcana.locator('label').filter(has_text=re.compile(r'^Trucchetto da Mago 2')).locator('select').select_option('reference:formula-ray')
  arcana.get_by_role('button',name='REGISTRA TRUCCHETTI DELL’ARCANO').click()
  for lvl in (6,7,8,9):arcana.locator('label').filter(has_text=re.compile(r'^Incantesimo da Mago di '+str(lvl))).locator('select').select_option('reference:arcana-'+str(lvl))
  arcana.get_by_role('button',name='REGISTRA MAESTRIA NELL’ARCANO').click()
  arcana.get_by_text(re.compile(r'^Abiurazione Arcana ·')).first.click()
  arcana.get_by_label('Bersaglio',exact=True).fill('Immondo dimostrativo')
  arcana.get_by_label('Distanza (m)',exact=True).fill('6')
  arcana.get_by_role('checkbox',name='Mi vede o mi sente').check()
  arcana.get_by_role('checkbox',name='Mostro il simbolo sacro').check()
  arcana.get_by_label('Totale TS Saggezza').fill('10')
  arcana.locator('label').filter(has_text=re.compile(r'^Piano d’origine')).locator('select').select_option('no')
  arcana.get_by_label('Grado di sfida (es. 1/2)').fill('2')
  arcana.get_by_role('button',name='ABIURAZIONE ARCANA · AZIONE').click()
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards')
  living.get_by_role('button',name='Cura Ferite',exact=False).first.click()
  living.locator('label').filter(has_text=re.compile(r'^Guarigione')).locator('select').select_option('ally')
  living.get_by_label('Totale 2d8',exact=True).fill('8')
  breaker=T('arcana-spell-breaker')
  breaker.get_by_role('checkbox',name=re.compile('Spezzaincantesimi')).check()
  breaker.get_by_label('Alleato curato',exact=True).fill('Alleato dimostrativo')
  breaker.get_by_label('PF mancanti effettivi').fill('8')
  breaker.locator('label').filter(has_text=re.compile(r'^Incantesimo attivo')).locator('select').select_option('reference:scribe-mirror')
  breaker.get_by_role('checkbox',name='L’incantesimo è effettivamente attivo sull’alleato').check()
  living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and len(a['dominio_arcano_gioco']['cantrips'])==2 and len(a['dominio_arcano_gioco']['mastery'])==4 and a['dominio_arcano_gioco']['abjured'][0]['kind']=='banished' and a['dominio_arcano_gioco']['lastBreak']['spell']=='Immagine Speculare' and a['slot_incantesimi'][0]['usati']==1,a
  print('ARCANA SAVED',a['dominio_arcano_gioco'],flush=True)
  # Twentieth: Crown uses actual Channel pool, short-rest recovery, ally
  # healing and damage transfer plus capstone.
  catalog['classes'].append({'name':'Paladino','source':src,'progression':[{'level':5,'label':'Attacco Extra'}]})
  catalog['subclasses'].append({'name':'Giuramento della Corona','parent':'Paladino','source':src,'id':'crown','progression':[{'level':3,'label':'Sfida del Campione; Sovvertire l’Andamento'},{'level':7,'label':'Affiliazione Divina'},{'level':15,'label':'Spirito Incrollabile'},{'level':20,'label':'Campione Esemplare'}]})
  card['name']='Collaudo locale · Corona 20'
  card['attributes']={'classe':'Paladino','sottoclasse':'Giuramento della Corona','livello':20,'regolamento':'2014','for':18,'des':12,'cos':14,'int':12,'sag':12,'car':18,'punti_ferita':'100','pf_attuali':'50','pf_temporanei':'0','classe_armatura':'16','dadi_vita':'20d10','bonus_competenza':'+6','equipaggiamento':['Mazza']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  crown=T('crown-panel')
  crown.get_by_label('Creatura 1',exact=True).fill('Orco dimostrativo')
  crown.get_by_label('Distanza (m)',exact=True).fill('6')
  crown.get_by_role('checkbox',name='Creatura visibile').check()
  crown.get_by_label('Totale TS Saggezza').fill('12')
  crown.get_by_role('button',name='SFIDA DEL CAMPIONE · AZIONE').click()
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  T('play-tab-combat').click();crown=T('crown-panel')
  crown.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('tide')
  crown.get_by_role('checkbox',name='Me stesso').check()
  crown.get_by_label('Risultato d6 (comune)').fill('3')
  crown.get_by_role('button',name='SOVVERTIRE L’ANDAMENTO · AZIONE BONUS').click()
  crown.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('allegiance')
  crown.get_by_label('Creatura protetta').fill('Alleato dimostrativo')
  crown.get_by_label('Distanza (m)',exact=True).fill('1.5')
  crown.get_by_role('checkbox',name='Un’altra creatura sta subendo i danni').check()
  crown.get_by_label('Danni che subirebbe').fill('10')
  crown.get_by_role('button',name='AFFILIAZIONE DIVINA · REAZIONE').click()
  crown.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('champion')
  crown.get_by_role('button',name='CAMPIONE ESEMPLARE · AZIONE').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='47' and a['corona_gioco']['lastTide']['amount']==7 and a['corona_gioco']['lastAllegiance']['damage']==10 and a['corona_gioco']['champion']['remaining']==600 and a['turno_gioco']['action'] and a['turno_gioco']['bonus'] and a['turno_gioco']['reaction'],a
  print('CROWN SAVED',a['corona_gioco'],flush=True)
  # Twenty-first: approved evil Oathbreaker, real control resource and
  # actual capstone aura and bonus attack (no weapon or spell slot consumed).
  catalog['subclasses'].append({'name':'Paladino Apostata','parent':'Paladino','source':src,'id':'apostate','progression':[{'level':3,'label':'Controllare Non Morti; Aspetto Terrificante'},{'level':7,'label':'Aura di Odio'},{'level':15,'label':'Resistenza Soprannaturale'},{'level':20,'label':'Signore del Terrore'}]})
  card['name']='Collaudo locale · Apostata 20'
  card['attributes']={'classe':'Paladino','sottoclasse':'Paladino Apostata','livello':20,'regolamento':'2014','allineamento':'Caotico Malvagio','apostata_permesso_dm':True,'for':18,'des':12,'cos':14,'int':12,'sag':12,'car':18,'punti_ferita':'100','pf_attuali':'100','classe_armatura':'16','dadi_vita':'20d10','bonus_competenza':'+6','equipaggiamento':['Mazza']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  apostate=T('oathbreaker-panel')
  apostate.get_by_label('Non morto',exact=True).fill('Scheletro dimostrativo')
  apostate.get_by_label('Distanza (m)',exact=True).fill('6')
  apostate.get_by_role('checkbox',name='Non morto visibile').check()
  apostate.get_by_label('Grado di sfida (es. 1/4)').fill('1/4')
  apostate.get_by_label('Totale TS Saggezza').fill('10')
  apostate.get_by_role('button',name='CONTROLLARE NON MORTI · AZIONE').click()
  T('turn-next-round').click()
  apostate.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('dread')
  apostate.get_by_role('button',name='SIGNORE DEL TERRORE · AZIONE').click()
  apostate.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('dread-enemy')
  apostate.get_by_label('Nemico spaventato').fill('Orco dimostrativo')
  apostate.get_by_label('Distanza (m)',exact=True).fill('6')
  for check in ('Creatura nemica','È spaventato da me','È l’inizio del suo turno'):apostate.get_by_role('checkbox',name=check).check()
  apostate.get_by_label('Numero del turno della creatura').fill('1')
  for i,v in enumerate(('1','2','3','4'),1):apostate.get_by_label('d10 · dado '+str(i),exact=True).fill(v)
  apostate.get_by_role('button',name='REGISTRA 4d10 PSICHICI').click()
  apostate.locator('label').filter(has_text=re.compile(r'^Privilegio')).locator('select').select_option('shadow-attack')
  apostate.get_by_label('Bersaglio delle ombre').fill('Orco dimostrativo')
  apostate.get_by_label('Distanza (m)',exact=True).fill('6')
  apostate.get_by_label('d20 effettivo',exact=True).fill('11')
  apostate.get_by_label('CA bersaglio').fill('15')
  for i,v in enumerate(('3','4','5'),1):apostate.get_by_label('d10 · dado '+str(i),exact=True).fill(v)
  apostate.get_by_role('button',name='ATTACCO DELLE OMBRE · AZIONE BONUS').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['apostata_gioco']['controlled']['target']=='Scheletro dimostrativo' and a['apostata_gioco']['lastDreadDamage']['damage']==10 and a['apostata_gioco']['lastShadowAttack']['damage']==16 and a['turno_gioco']['action'] and a['turno_gioco']['bonus'],a
  print('OATHBREAKER SAVED',a['apostata_gioco'],flush=True)
  # Twenty-second synthetic character: deep gnome Fighter innate spells,
  # no spellcasting slots and separate racial uses.
  for rid,name,level,duration,concentration in [('svirf-blind','Cecità/Sordità',2,'1 minuto','No'),('svirf-anti','Anti-Individuazione',3,'8 ore','No')]:
   catalog['baseSpells'].append({'id':'reference:'+rid,'reference_ids':[rid],'referenceOnly':True,'type':'spell','name':name,'source':src,'attributes':{'livello':level,'tempo_lancio':'1 azione','durata':duration,'concentrazione':concentration}})
   catalog['baseSpellAccess'].append({'name':name,'spellLevel':level,'classes':['wizard'],'coreIndexed':True})
  card['name']='Collaudo locale · Gnomo Svirfneblin'
  card['attributes']={'classe':'Guerriero','sottoclasse':'','livello':4,'regolamento':'2014','razza':'Gnomo delle Profondità','for':16,'des':14,'cos':14,'int':16,'sag':12,'car':10,'punti_ferita':'40','pf_attuali':'40','classe_armatura':'16','dadi_vita':'4d10','bonus_competenza':'+2','talenti':['Magia degli Svirfneblin']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  T('play-tab-spells').click();living=T('living-cards')
  living.get_by_role('button',name='Cecità/Sordità',exact=False).first.click()
  innate=T('svirfneblin-cast')
  innate.get_by_label('Bersaglio di Cecità/Sordità').fill('Orco dimostrativo')
  innate.get_by_label('Distanza (m)',exact=True).fill('6')
  innate.get_by_role('checkbox',name='Creatura visibile').check()
  innate.locator('label').filter(has_text=re.compile(r'^Condizione')).locator('select').select_option('blind')
  innate.get_by_label('Totale TS Costituzione').fill('10')
  living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click()
  T('play-tab-combat').click();innate=T('svirfneblin-panel')
  innate.get_by_label('Totale nuovo TS').fill('14')
  innate.get_by_role('checkbox',name='È il termine del turno della creatura').check()
  innate.get_by_role('button',name='REGISTRA NUOVO TS').click()
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards')
  living.get_by_role('button',name='GRIMORIO',exact=True).click()
  living.get_by_role('button',name='Anti-Individuazione',exact=False).first.click()
  living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['svirfneblin_gioco']['lastRepeat']['success'] and a['svirfneblin_gioco']['lastCast']['self'] and a['svirfneblin_gioco']['lastCast']['materialFree'] and not a.get('slot_incantesimi') and a['effetti_attivi'][0]['name']=='Anti-Individuazione',a
  assert any(r['id']=='tf:svirf-blindness' and r['usati']==1 for r in a['risorse_gioco']),a['risorse_gioco']
  assert not errors,errors
  print('SVIRFNEBLIN SAVED',a['svirfneblin_gioco'],flush=True)
  # Twenty-third synthetic character: optional campaign feature, shared
  # Sorcery Point consumed after a genuinely failed ability check.
  catalog['classes'].append({'name':'Stregone','source':src,'progression':[{'level':2,'label':'Punti Stregoneria'},{'level':5,'label':'Guida Magica'}]})
  card['name']='Collaudo locale · Stregone 5'
  card['attributes']={'classe':'Stregone','sottoclasse':'','livello':5,'regolamento':'2014','for':10,'des':12,'cos':14,'int':12,'sag':14,'car':18,'punti_ferita':'35','pf_attuali':'35','classe_armatura':'12','dadi_vita':'5d6','bonus_competenza':'+3'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click()
  page.get_by_role('checkbox',name=re.compile('Guida Magica · opzione')).check()
  page.get_by_label('Tipo di tiro').select_option('ability')
  page.get_by_label('Risultato naturale del d20',exact=True).fill('5')
  page.locator('label').filter(has_text=re.compile(r'^Privilegio sul tiro')).locator('select').select_option('magical-guidance')
  page.get_by_label('CD della prova fallita',exact=True).fill('15')
  page.get_by_label('Nuovo d20',exact=True).fill('18')
  assert '18' in T('check-result').inner_text(),T('check-result').inner_text()
  page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['guida_magica_gioco'] and any(r['id']=='tf:sorcery' and r['usati']==1 for r in a['risorse_gioco']),a
  assert not errors,errors
  print('MAGICAL GUIDANCE SAVED',a['risorse_gioco'],flush=True)
  # Twenty-fourth synthetic character: real Ranger optional Canny and
  # Tireless, tracked action/use and actual short-rest exhaustion recovery.
  catalog['classes'].append({'name':'Ranger','source':src,'progression':[{'level':1,'label':'Esploratore Esperto'},{'level':6,'label':'Girovago'},{'level':10,'label':'Instancabile'}]})
  card['name']='Collaudo locale · Ranger Esploratore Esperto 10'
  card['attributes']={'classe':'Ranger','sottoclasse':'','livello':10,'regolamento':'2014','for':12,'des':16,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'70','pf_attuali':'70','classe_armatura':'15','dadi_vita':'10d10','bonus_competenza':'+4','competenze':['Sopravvivenza'],'linguaggi':['Comune'],'velocita':'9 m','indebolimento':'1'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  deft=T('deft-explorer');deft.get_by_role('checkbox',name=re.compile('Sostituisce Esploratore Nato')).check()
  deft.locator('label').filter(has_text=re.compile(r'^Abilità di Astuto')).locator('select').select_option('Sopravvivenza')
  deft.locator('label').filter(has_text=re.compile(r'^Lingua 1')).locator('select').select_option('Nanico')
  deft.locator('label').filter(has_text=re.compile(r'^Lingua 2')).locator('select').select_option('Elfico')
  deft.get_by_role('button',name='REGISTRA ASTUTO').click()
  deft.get_by_text(re.compile(r'^Instancabile ·')).first.click()
  deft.get_by_label('Risultato d8',exact=True).fill('5')
  deft.get_by_role('button',name='INSTANCABILE · AZIONE').click()
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['ranger_esploratore_esperto_gioco']['skill']=='Sopravvivenza' and a['ranger_esploratore_esperto_gioco']['languages']==['Nanico','Elfico'] and a['pf_temporanei']=='8' and a['indebolimento']=='0' and any(r['id']=='tf:ranger-tireless' and r['usati']==1 for r in a['risorse_gioco']),a
  assert not errors,errors
  print('DEFT EXPLORER SAVED',a['ranger_esploratore_esperto_gioco'],flush=True)
  # Twenty-fifth character: alternative Ranger privileges share real actions,
  # a hit-based concentration mark, first-hit damage and a no-slot spell.
  next(r for r in catalog['classes'] if r['name']=='Ranger')['progression'].append({'level':5,'label':'Attacco Extra'})
  catalog.setdefault('subclassSpells',[]).append({'name':'Percezione delle Bestie','id':'reference:fixture-beast-sense','reference_ids':['fixture-beast-sense'],'type':'spell','referenceOnly':True,'source':src,'attributes':{'livello':2,'tempo_lancio':'1 azione','durata':'Concentrazione, fino a 1 ora','concentrazione':'Sì'}})
  card['name']='Collaudo locale · Ranger Avversario e Velo 10'
  card['attributes']={'classe':'Ranger','sottoclasse':'','livello':10,'regolamento':'2014','for':12,'des':16,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'70','pf_attuali':'70','classe_armatura':'15','dadi_vita':'10d10','bonus_competenza':'+4','equipaggiamento':['Mazza'],'slot_incantesimi':[{'livello':2,'totale':3,'usati':0,'recupero':'lungo'}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  ranger=T('optional-ranger')
  for name in ('Avversario Prescelto','Consapevolezza Primitiva','Velo della Natura'):
   ranger.get_by_role('checkbox',name=re.compile('^'+name)).check()
  ranger.get_by_role('button',name='VELO DELLA NATURA · AZIONE BONUS').click()
  combat=T('combat-attack-panel')
  def ranger_hit(mark=False):
   combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click()
   combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-mace')
   combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit')
   foe=T('favored-foe-hit')
   if mark:foe.get_by_role('checkbox',name=re.compile('Contrassegna questa creatura')).check()
   foe.get_by_label('Creatura colpita',exact=True).fill('Orco dimostrativo')
   foe.get_by_label('Danni effettivi del colpo (prima del bonus)',exact=True).fill('5')
   if mark:
    foe.get_by_role('checkbox',name=re.compile('Applica il danno aggiuntivo')).check()
    foe.get_by_label('d6 · danno aggiuntivo 1',exact=True).fill('4')
   combat.get_by_role('button',name='REGISTRA ESITO').click()
  ranger_hit(True);ranger_hit()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['attacks'][0]['favoredFoe']['extra']==4 and a['turno_gioco']['attacks'][1]['favoredFoe']['extra']==0 and all(r['roll']=='advantage' for r in a['turno_gioco']['attacks']) and a['turno_gioco']['bonus'] and any(r['id']=='tf:ranger-favored-foe' and r['concentration'] for r in a['effetti_attivi']),a
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Percezione delle Bestie',exact=False).first.click();living.get_by_role('button',name='LANCIA SENZA SLOT · 1/1').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['slot_incantesimi'][0]['usati']==0 and any(r['id']=='tf:ranger-primal-beasts' and r['usati']==1 for r in a['risorse_gioco']) and len(a['effetti_attivi'])==1 and a['effetti_attivi'][0]['name']=='Percezione delle Bestie',a
  assert not errors,errors
  print('RANGER ALTERNATIVES SAVED',a['ranger_opzioni_gioco'],a['risorse_gioco'],flush=True)
  # Twenty-sixth: base Fighter, no chosen style or subclass automation,
  # actual three individually recorded attacks with a single action budget.
  next(r for r in catalog['classes'] if r['name']=='Guerriero')['progression'] += [{'level':5,'label':'Attacco Extra (2 attacchi)'},{'level':11,'label':'Attacco Extra (3 attacchi)'}]
  card['name']='Collaudo locale · Guerriero 11'
  card['attributes']={'classe':'Guerriero','sottoclasse':'','livello':11,'regolamento':'2014','for':16,'des':14,'cos':14,'int':12,'sag':10,'car':10,'punti_ferita':'80','pf_attuali':'80','classe_armatura':'16','dadi_vita':'11d10','bonus_competenza':'+4','equipaggiamento':['Mazza']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();combat=T('combat-attack-panel')
  for i in range(3):
   combat.get_by_role('button',name=f'ATTACCA ({3-i})',exact=True).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-mace');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');combat.get_by_role('button',name='REGISTRA ESITO').click()
  assert T('play-attack').is_disabled()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and len(a['turno_gioco']['attacks'])==3 and a['turno_gioco']['attackActions']==1,a
  print('BASE FIGHTER THREE ATTACKS SAVED',len(a['turno_gioco']['attacks']),flush=True)
  # Twenty-seventh: advance Ranger alone, replace a known style from a
  # multiclass grant with another legal Ranger style and retain one style.
  catalog['subclasses'].append({'name':'Cacciatore','parent':'Ranger','source':src,'id':'hunter','progression':[{'level':3,'label':'Preda del Cacciatore'}]})
  card['name']='Collaudo locale · Ranger Paladino'
  card['attributes']={'classe':'Ranger','sottoclasse':'Cacciatore','livello':5,'livelli_classi':[{'classe':'Ranger','livello':3,'sottoclasse':'Cacciatore'},{'classe':'Paladino','livello':2,'sottoclasse':''}],'regolamento':'2014','for':16,'des':14,'cos':14,'int':12,'sag':16,'car':16,'punti_ferita':'40','pf_attuali':'40','classe_armatura':'16','dadi_vita':'3d10 + 2d10','bonus_competenza':'+3','privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'fighting-styles':['ranger-2:archery','paladin-2:protection']},'short':False,'long':False}}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('open-level-up').click();T('multiclass-level-choice').select_option('Ranger');T('ability-advance-mode').select_option('scores');T('ability-advance-first').select_option('des');T('ability-advance-second').select_option('des')
  page.locator('summary').filter(has_text=re.compile(r'^Versatilità Marziale')).click();T('martial-style-from').select_option('paladin-2');T('martial-style-to').select_option('twoWeapon');T('review-multi-level').click();assert 'Stile sostituito:' in page.locator('body').inner_text()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['privilegi_classe_gioco']['items']['fighting-styles']==['ranger-2:archery','paladin-2:twoWeapon'] and [r['livello'] for r in a['livelli_classi']]==[4,2] and str(a['des'])=='16',a
  print('MARTIAL VERSATILITY SAVED',a['privilegi_classe_gioco']['items'],flush=True)
  assert not errors,errors
  # Twenty-eighth synthetic character: real dedicated weapon on rest,
  # healing/action Ki triggers a free bonus attack; another new turn's
  # miss is converted via Focused Aim with two real Ki and actual CA.
  card['name']='Collaudo locale · Monaco Guerriero 6'
  card['attributes']={'classe':'Monaco','sottoclasse':'','livello':6,'livelli_classi':[{'classe':'Monaco','livello':5,'sottoclasse':''},{'classe':'Guerriero','livello':1,'sottoclasse':''}],'regolamento':'2014','for':12,'des':16,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'40','pf_attuali':'20','classe_armatura':'16','dadi_vita':'5d8 + 1d10','bonus_competenza':'+3','equipaggiamento':['Stocco']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();monk=T('optional-monk')
  for name in ('Arma Personalizzata','Attacco Infuso di Ki','Guarigione Accelerata','Mira Focalizzata'):
   monk.get_by_role('checkbox',name=name,exact=True).check()
  T('play-tab-rest').click();T('play-short-rest').click();dedicated=T('monk-dedicated-rest');dedicated.locator('select').select_option('fixture-rapier');dedicated.get_by_role('checkbox',name='Ho toccato l’arma al termine del riposo').check();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  T('play-tab-combat').click();monk=T('optional-monk');monk.get_by_label('Risultato dado Arti Marziali',exact=True).fill('5');monk.get_by_role('button',name='GUARIGIONE ACCELERATA · AZIONE').click()
  combat=T('combat-attack-panel');combat.get_by_role('button',name='ATTACCO INFUSO DI KI · ATTACCO BONUS',exact=True).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-rapier');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');combat.get_by_role('button',name='REGISTRA ESITO').click()
  T('turn-next-round').click();combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-rapier');combat.locator('label').filter(has_text=re.compile(r'^Risultato naturale')).locator('input').fill('2');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('miss')
  combat.get_by_text('Mira Focalizzata · attacco mancato',exact=True).click();combat.get_by_role('checkbox',name='Usa Ki per aumentare il tiro').check();combat.get_by_label('Punti Ki (1–3)',exact=True).fill('2');combat.get_by_label('CA effettiva del bersaglio',exact=True).fill('12');combat.get_by_role('button',name='REGISTRA ESITO').click()
  assert combat.get_by_role('button',name='ATTACCO INFUSO DI KI · ATTACCO BONUS',exact=True).is_visible()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='28' and a['monaco_opzioni_gioco']['weapon']['id']=='fixture-rapier' and a['turno_gioco']['attacks'][0]['focusedAim']['points']==2 and a['turno_gioco']['attacks'][0]['outcome']=='hit' and a['turno_gioco']['kiActionSpent'] and any(r['id']=='tf:ki' and r['usati']==4 for r in a['risorse_gioco']),a
  assert not errors,errors
  print('MONK OPTIONAL KI SAVED',a['monaco_opzioni_gioco'],a['risorse_gioco'],flush=True)
  # Twenty-ninth: actual base Ranger hiding, bonus action and unseen target.
  card['name']='Collaudo locale · Ranger 18'
  card['attributes']={'classe':'Ranger','sottoclasse':'','livello':18,'regolamento':'2014','for':12,'des':16,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'100','pf_attuali':'100','classe_armatura':'15','dadi_vita':'18d10','bonus_competenza':'+6','competenze':['Furtività'],'equipaggiamento':['Mazza']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  r=T('ranger-base-panel');r.get_by_text('Nascondersi in Piena Vista',exact=True).click()
  r.get_by_role('checkbox',name='Ho usato materiali naturali adatti').check();r.get_by_role('checkbox',name='È trascorso un minuto effettivo').check();r.get_by_role('button',name='REGISTRA MIMETIZZAZIONE').click()
  page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click()
  page.get_by_label('Tipo di tiro').select_option('skill')
  page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Furtività')
  page.get_by_label('Nascondersi nel turno').select_option('surface')
  h=T('ranger-hide-facts');h.get_by_label('Creatura rispetto alla quale ti nascondi').fill('Guardia dimostrativa');h.get_by_label('Percezione/CD effettiva confermata').fill('15');h.get_by_role('checkbox',name='Il Master conferma che posso nascondermi').check()
  page.get_by_role('checkbox',name='Superficie solida alta e larga almeno quanto me').check();page.get_by_role('checkbox',name='Uso Svanire come azione bonus').check()
  page.get_by_label('Risultato naturale del d20',exact=True).fill('7')
  page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['ranger_nascondersi_gioco']['last']['success'] and a['ranger_mimetismo_gioco']['stage']=='hidden' and a['turno_gioco']['bonus'] and not a['turno_gioco']['action'],a
  combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click()
  combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-mace');combat.get_by_role('checkbox',name='Non riesco a vedere il bersaglio').check();combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');combat.get_by_role('button',name='REGISTRA ESITO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['ranger_mimetismo_gioco']['stage']=='none' and a['turno_gioco']['attacks'][0]['roll']=='normal',a
  assert not errors,errors
  print('BASE RANGER CAMOUFLAGE VANISH FERAL SAVED',a['ranger_mimetismo_gioco'],flush=True)
  # Thirtieth: Foe Slayer attacks a real favored type, corrects the
  # weapon strike and later adds its flat Wisdom modifier to an unseen
  # creature hit by a verified feat cantrip.
  for w in catalog['weapons']:
   if w['id']=='fixture-mace':w.update({'damageDice':'1d6','damageType':'contundente'})
  catalog['baseSpells'].append({'id':'reference:fixture-foe-fire','reference_ids':['fixture-foe-fire'],'name':'Dardo di Fuoco','type':'spell','referenceOnly':True,'source':src,'attributes':{'livello':0,'tempo_lancio':'1 azione','durata':'Istantanea','attacco_incantesimo':'ranged','danno_dadi_verificati':{'mode':'attack','count':1,'sides':10,'up':0,'fixed':0}}})
  catalog['baseSpellAccess'].append({'name':'Dardo di Fuoco','spellLevel':0,'classes':['wizard'],'coreIndexed':True})
  card['name']='Collaudo locale · Ranger 20'
  card['attributes']={'classe':'Ranger','sottoclasse':'','livello':20,'regolamento':'2014','for':16,'des':16,'cos':14,'int':16,'sag':18,'car':10,'punti_ferita':'100','pf_attuali':'100','classe_armatura':'15','dadi_vita':'20d10','bonus_competenza':'+6','equipaggiamento':['Mazza'],'ranger_esplorazione_gioco':{'enemies':[{'type':'undead','races':[],'language':''}],'terrains':[]},'talenti':[{'nome':'Iniziato Alla Magia','automazione':'magic-initiate','classe_talento':'wizard','trucchetti_talento':[{'name':'Dardo di Fuoco','id':'fixture-foe-fire','level':0}]}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click()
  combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-mace');combat.locator('label').filter(has_text=re.compile(r'^Risultato naturale')).locator('input').fill('2');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('miss')
  foe=T('foe-slayer');foe.locator('summary').click();foe.get_by_label('Applica il modificatore').select_option('attack');foe.get_by_label('Creatura attaccata').fill('Ghoul dimostrativo');foe.get_by_label('Tipo o razza della creatura').select_option(label='Non morti');foe.get_by_label('CA effettiva del bersaglio').fill('14')
  combat.get_by_role('button',name='REGISTRA ESITO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['attacks'][0]['outcome']=='hit' and a['turno_gioco']['lastFoeSlayer']['after']==15,a
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards')
  living.get_by_role('button',name='Dardo di Fuoco',exact=False).first.click()
  aug=living.locator('details').filter(has=page.get_by_text('Modificatori del tiro per colpire',exact=True));aug.locator('summary').click()
  aug.get_by_role('checkbox',name=re.compile('Registra tiro effettivo')).check();aug.get_by_label('Bersaglio',exact=True).fill('Ghoul dimostrativo');aug.get_by_label('Primo d20 effettivo').fill('15');aug.get_by_label('CA effettiva bersaglio').fill('14');aug.get_by_role('checkbox',name='Non riesco a vedere il bersaglio (Sensi Ferini)').check()
  foe=T('foe-slayer');foe.locator('summary').click();foe.get_by_label('Applica il modificatore').select_option('damage');foe.get_by_label('Tipo o razza della creatura').select_option(label='Non morti')
  damage=living.locator('details').filter(has=page.get_by_text(re.compile(r'^Calcola danni ·'))).first;damage.locator('summary').first.click()
  for i,val in enumerate(('1','2','3','4')):damage.locator('input[type=number]').nth(i).fill(val)
  living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['lastFoeSlayer']['mode']=='damage' and a['turno_gioco']['lastSpellDamage']['total']==14 and a['turno_gioco']['lastSpellAugment']['natural']==15,a
  assert not errors,errors
  print('FOE SLAYER WEAPON AND SPELL SAVED',a['turno_gioco']['lastFoeSlayer'],a['turno_gioco']['lastSpellDamage'],flush=True)
  # Thirty-first: actual Ranger/Paladin distinct style cantrip grants
  # and replacement only at the class chosen in the level-up review.
  for rid,name,classes in [('style-flame','Produrre Fiamma',['druid']),('style-shillelagh','Randello Incantato',['druid']),('style-sacred','Fiamma Sacra',['cleric']),('style-thaum','Taumaturgia',['cleric'])]:
   catalog['baseSpells'].append({'id':'reference:'+rid,'reference_ids':[rid],'name':name,'type':'spell','referenceOnly':True,'source':src,'attributes':{'livello':0,'tempo_lancio':'1 azione','durata':'Istantanea'}})
   catalog['baseSpellAccess'].append({'name':name,'spellLevel':0,'classes':classes,'coreIndexed':True})
  for row in catalog['baseSpellAccess']:
   if row['name']=='Guida' and 'druid' not in row['classes']:row['classes'].append('druid')
  card['name']='Collaudo locale · Ranger Paladino stili magici'
  card['attributes']={'classe':'Ranger','sottoclasse':'Cacciatore','livello':5,'livelli_classi':[{'classe':'Ranger','livello':3,'sottoclasse':'Cacciatore'},{'classe':'Paladino','livello':2,'sottoclasse':''}],'regolamento':'2014','for':16,'des':14,'cos':14,'int':12,'sag':16,'car':16,'punti_ferita':'40','pf_attuali':'40','classe_armatura':'16','dadi_vita':'3d10 + 2d10','bonus_competenza':'+3'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  cf=T('class-features');cf.get_by_label('Stile Ranger · livello 2',exact=True).select_option('druidic-warrior');cf.get_by_role('button',name='APPRENDI STILE').first.click();cf.get_by_label('Stile Paladino · livello 2',exact=True).select_option('blessed-warrior');cf.get_by_role('button',name='APPRENDI STILE').first.click()
  cantrips=T('style-cantrips');cantrips.get_by_label('Trucchetto 1 (Ranger)').select_option('formula-guidance');cantrips.get_by_label('Trucchetto 2 (Ranger)').select_option('style-flame');cantrips.get_by_role('button',name='APPRENDI DUE TRUCCHETTI').first.click()
  cantrips.get_by_label('Trucchetto 1 (Paladino)').select_option('formula-guidance');cantrips.get_by_label('Trucchetto 2 (Paladino)').select_option('style-sacred');cantrips.get_by_role('button',name='APPRENDI DUE TRUCCHETTI').first.click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['trucchetti_stile_gioco']['ranger'][1]['name']=='Produrre Fiamma' and a['trucchetti_stile_gioco']['paladin'][1]['name']=='Fiamma Sacra',a
  T('open-level-up').click();T('multiclass-level-choice').select_option('Ranger');T('ability-advance-mode').select_option('scores');T('ability-advance-first').select_option('des');T('ability-advance-second').select_option('des')
  replace=T('style-cantrip-advance');replace.locator('summary').click();replace.get_by_label('Trucchetto da sostituire').select_option('style-flame');replace.get_by_label('Nuovo trucchetto').select_option('style-shillelagh');T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['trucchetti_stile_gioco']['ranger'][1]['name']=='Randello Incantato' and a['trucchetti_stile_gioco']['paladin'][1]['name']=='Fiamma Sacra' and [r['livello'] for r in a['livelli_classi']]==[4,2],a
  print('CASTER STYLES AND LEVEL REPLACEMENT SAVED',a['trucchetti_stile_gioco'],flush=True)
  # Thirty-second: three style grants on two classes, independent d6,
  # actual blindsight attack and damage interception with a held weapon.
  card['name']='Collaudo locale · Guerriero Paladino stili marziali'
  card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':12,'livelli_classi':[{'classe':'Guerriero','livello':10,'sottoclasse':'Campione'},{'classe':'Paladino','livello':2,'sottoclasse':''}],'regolamento':'2014','for':16,'des':14,'cos':14,'int':12,'sag':16,'car':16,'punti_ferita':'90','pf_attuali':'90','classe_armatura':'16','dadi_vita':'10d10 + 2d10','bonus_competenza':'+4','equipaggiamento':['Mazza'],'equipaggiamento_attivo':{'main':{'card_id':'fixture-mace','name':'Mazza','type':'weapon'}}}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();cf=T('class-features')
  for label,style in [('Stile Guerriero · livello 1','blind-fighting'),('Stile Campione · livello 10','superior-technique'),('Stile Paladino · livello 2','interception')]:
   cf.get_by_label(label,exact=True).select_option(style);cf.get_by_role('button',name='APPRENDI STILE').first.click()
  battle=T('battle-master-panel');battle.get_by_label('Tecnica Superiore · manovra').select_option('precision');battle.get_by_role('button',name='APPRENDI MANOVRA DI TECNICA SUPERIORE').click()
  combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-mace')
  combat.get_by_role('checkbox',name='Non riesco a vedere il bersaglio').check();T('blind-fighting').get_by_label('Distanza del bersaglio (metri)').fill('3')
  combat.get_by_label('Manovra prima dell’esito').select_option('precision');combat.locator('label').filter(has_text=re.compile(r'^Risultato naturale')).locator('input').fill('12');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');combat.get_by_label('Dado 1',exact=True).fill('4');combat.get_by_role('button',name='REGISTRA ESITO').click()
  inter=T('optional-combat-styles');inter.get_by_text('Intercettazione · reazione',exact=True).click();inter.get_by_label('Creatura colpita').fill('Alleato dimostrativo');inter.get_by_label('Distanza della creatura (m)').fill('1.5')
  for label in ('È un’altra creatura','Vedo l’aggressore','L’attacco ha colpito'):inter.get_by_role('checkbox',name=label).check()
  inter.get_by_label('Danni del colpo').fill('15');inter.get_by_label('Risultato d10').fill('8');inter.get_by_role('button',name='INTERCETTA · REAZIONE').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['attacks'][0]['roll']=='normal' and a['turno_gioco']['attacks'][0]['maneuver']['attackBonus']==4 and a['turno_gioco']['lastInterception']['remaining']==3 and a['turno_gioco']['reaction'] and any(r['id']=='tf:superiority-technique' and r['usati']==1 for r in a['risorse_gioco']),a
  print('BLINDSIGHT TECHNIQUE INTERCEPTION SAVED',a['turno_gioco']['lastInterception'],flush=True)
  # Thirty-third: Empty Body, shared Ki, actual resistance in the
  # damage panel, unarmed magical hit, rest and self Astral Projection.
  catalog['baseSpells'].append({'id':'reference:fixture-astral','reference_ids':['fixture-astral'],'name':'Proiezione Astrale','type':'spell','referenceOnly':True,'source':src,'attributes':{'livello':9,'tempo_lancio':'1 ora','durata':'Speciale','concentrazione':'No'}})
  catalog['baseSpellAccess'].append({'name':'Proiezione Astrale','spellLevel':9,'classes':['wizard','cleric','warlock'],'coreIndexed':True})
  card['name']='Collaudo locale · Monaco Guerriero Corpo Vuoto'
  card['attributes']={'classe':'Monaco','sottoclasse':'','livello':20,'livelli_classi':[{'classe':'Monaco','livello':18,'sottoclasse':''},{'classe':'Guerriero','livello':2,'sottoclasse':''}],'regolamento':'2014','for':12,'des':16,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'100','pf_attuali':'100','classe_armatura':'16','dadi_vita':'18d8 + 2d10','bonus_competenza':'+6'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  T('empty-body-monk').get_by_role('button',name='CORPO VUOTO · AZIONE · 4 KI').click()
  T('play-amount').fill('11');T('play-damage').click();T('damage-type').select_option('Psichico')
  assert '5 danni effettivi' in T('resolved-damage').inner_text();T('apply-resolved-damage').click()
  T('turn-next-round').click();combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('unarmed');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');combat.get_by_role('button',name='REGISTRA ESITO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='95' and a['turno_gioco']['attacks'][0]['roll']=='advantage' and a['turno_gioco']['attacks'][0]['kiEmpowered'] and any(r['id']=='tf:ki' and r['usati']==4 for r in a['risorse_gioco']),a
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Proiezione Astrale',exact=False).first.click();living.get_by_role('button',name='REGISTRA PROIEZIONE ASTRALE COMPLETATA · 8 KI',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and any(r['id']=='tf:ki' and r['usati']==8 for r in a['risorse_gioco']) and not any(r['id']=='tf:monk-empty-body' for r in a['effetti_attivi']) and any(r['name']=='Proiezione Astrale' and r['mode']=='manual' for r in a['effetti_attivi']),a
  print('EMPTY BODY RESISTANCE AND ASTRAL PROJECTION SAVED',a['risorse_gioco'],flush=True)
  # Thirty-fourth: physical missile caught, returned at long range
  # selecting the lower d20, one Ki and no additional action/reaction.
  card['name']='Collaudo locale · Monaco Deviare Proiettili'
  card['attributes']={'classe':'Monaco','sottoclasse':'','livello':6,'regolamento':'2014','for':12,'des':16,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'50','pf_attuali':'50','classe_armatura':'16','dadi_vita':'6d8','bonus_competenza':'+3'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  T('play-amount').fill('12');T('play-damage').click();T('damage-kind').select_option('ranged-weapon-hit');T('damage-type').select_option('Perforante');T('damage-reaction').select_option('deflect')
  page.get_by_label('Risultato del d10',exact=True).fill('5');page.get_by_role('checkbox',name='Proiettile afferrabile e una mano libera').check();page.get_by_role('checkbox',name='Rilancia il proiettile (1 Ki)').check()
  ret=T('return-missile')
  for label,value in [('Bersaglio del rilancio','Arciere dimostrativo'),('Distanza del rilancio (m)','7'),('CA del bersaglio del rilancio','12'),('Primo d20 del rilancio','17'),('Secondo d20 (se necessario)','8')]:ret.get_by_label(label,exact=True).fill(value)
  ret.get_by_label('Tipo di danno del proiettile').select_option('Perforante');ret.get_by_label('Dado Arti Marziali 1 (d6, facoltativo)').fill('5')
  assert '0 danni effettivi' in T('resolved-damage').inner_text();T('apply-resolved-damage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='50' and a['turno_gioco']['reaction'] and not a['turno_gioco']['action'] and a['turno_gioco']['returnedMissile']['natural']==8 and a['turno_gioco']['returnedMissile']['damage']==8 and any(r['id']=='tf:ki' and r['usati']==1 for r in a['risorse_gioco']),a
  print('DEFLECT RETURN MISSILE SAVED',a['turno_gioco']['returnedMissile'],flush=True)
  # Thirty-fifth: Monk 9 combined with Rogue; real wall segment,
  # unresolved position blocks the turn, actual fall uses Slow Fall.
  card['name']='Collaudo locale · Monaco Ladro Superfici'
  card['attributes']={'classe':'Monaco','sottoclasse':'','livello':12,'livelli_classi':[{'classe':'Monaco','livello':9,'sottoclasse':''},{'classe':'Ladro','livello':3,'sottoclasse':''}],'regolamento':'2014','for':12,'des':16,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'70','pf_attuali':'70','classe_armatura':'16','dadi_vita':'12d8','bonus_competenza':'+4','velocita':'13.5 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  surface=T('monk-surface');surface.get_by_label('Distanza percorsa (m)').fill('6');surface.get_by_label('Movimento effettivo rimasto (m)').fill('9');surface.get_by_label('Punto di arrivo').select_option('unsupported')
  assert 'Costo: 6 m' in surface.inner_text();surface.get_by_role('button',name='Registra percorso').click();T('turn-next-round').click()
  assert 'Prima del prossimo turno registra l’arrivo effettivo' in surface.inner_text()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['monkSurface']['position']=='wall' and a['turno_gioco']['round']==1,a
  page.reload();T('character-sheet').wait_for();surface=T('monk-surface');surface.get_by_label('Altezza reale della caduta (m)').fill('6')
  surface.get_by_label('d6 caduta 1',exact=True).fill('4');surface.get_by_label('d6 caduta 2',exact=True).fill('5')
  surface.get_by_test_id('damage-reaction').select_option('slow-fall')
  assert '0 danni effettivi' in surface.get_by_test_id('resolved-damage').inner_text();surface.get_by_test_id('apply-resolved-damage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='70' and a['turno_gioco']['reaction'] and a['turno_gioco']['monkSurface']['position']=='fallen',a
  T('turn-next-round').click();surface.get_by_label('Superficie',exact=True).select_option('liquid');surface.get_by_label('Terreno',exact=True).select_option('magical');surface.get_by_label('Distanza percorsa (m)').fill('3');surface.get_by_label('Movimento effettivo rimasto (m)').fill('6');surface.get_by_label('Punto di arrivo').select_option('unsupported');surface.get_by_role('button',name='Registra percorso').click()
  surface.get_by_role('button',name='Terminato sulla superficie: passo al nuoto').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='70' and a['turno_gioco']['round']==2 and a['turno_gioco']['monkSurface']['position']=='swim' and a['turno_gioco']['monkSurface']['cost']==6,a
  print('MONK SURFACE MOVEMENT, FALL AND SWIM SAVED',a['turno_gioco']['monkSurface'],flush=True)
  # Thirty-sixth to thirty-eighth: a Warlock ASI permits exactly one
  # Tasha option, forces every invalid invocation to be replaced, preserves
  # a Wizard's spell, switches a pact, and preserves spent Mystic Arcanum.
  catalog['classes'].append({'name':'Warlock','source':src,'progression':[{'level':1,'label':'Magia del Patto'},{'level':4,'label':'Aumento dei punteggi di caratteristica'}]})
  catalog['subclasses'].append({'id':'fixture-fiend','name':'L’Immondo','parent':'Warlock','source':src,'progression':[{'level':1,'label':'Benedizione dell’Oscuro'}]})
  catalog.setdefault('featureInventory',[]).append({'id':'fixture-versa','name':'Versatilità Occulta','parent':'Warlock','level':4,'source':src})
  catalog.setdefault('invocations',[]).extend({'id':'fixture-inv-'+k,'key':k,'name':n,'source':src} for k,n in [('agonizing','Deflagrazione Agonizzante'),('repelling','Deflagrazione Respingente'),('devil','Vista del Diavolo'),('armor','Armatura delle Ombre'),('ancient-secrets','Libro degli Antichi Segreti'),('investment-chain','Investitura del Signore delle Catene')])
  for ident,n,l in [('versa-blast','Deflagrazione Occulta',0),('versa-chill','Tocco Gelido',0),('versa-circle','Cerchio di Morte',6),('versa-flesh','Carne in Pietra',6)]:
   catalog['baseSpells'].append({'id':'reference:'+ident,'reference_ids':[ident],'name':n,'type':'spell','referenceOnly':True,'source':src,'attributes':{'livello':l,'tempo_lancio':'1 azione','durata':'Istantanea'}})
   catalog['baseSpellAccess'].append({'name':n,'spellLevel':l,'classes':['warlock'],'coreIndexed':True})
  def selected_spell(n,i,l,cls='warlock'):
   return {'nome':n,'reference_id':i,'classe_incantatrice':cls,'livello_incantesimo':l}
  wizard_spell=selected_spell('Raggio di Gelo','formula-ray',0,'wizard')
  blast=selected_spell('Deflagrazione Occulta','versa-blast',0)
  wbase={'classe':'Warlock','sottoclasse':'L’Immondo','livello':5,'livelli_classi':[{'classe':'Warlock','livello':3,'sottoclasse':'L’Immondo'},{'classe':'Mago','livello':2,'sottoclasse':'Scuola di Invocazione'}],'regolamento':'2014','for':12,'des':14,'cos':14,'int':16,'sag':12,'car':16,'punti_ferita':'40','pf_attuali':'40','classe_armatura':'14','dadi_vita':'3d8 + 2d6','bonus_competenza':'+3','incantesimi':[blast,wizard_spell],'suppliche_conosciute':['agonizing','repelling'],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['tome'],'warlock-tome-cantrips':['guida']},'short':False,'long':False}}
  def open_warlock_advance(attributes,kind):
   card['attributes']=attributes
   page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
   T('open-level-up').click();T('multiclass-level-choice').select_option('Warlock');T('ability-advance-mode').select_option('scores');T('ability-advance-first').select_option('des');T('ability-advance-second').select_option('des')
   v=T('warlock-versatility');v.locator('summary').click();v.get_by_label('Opzione Versatilità Occulta').select_option(kind);return v
  def confirm_warlock_advance():
   T('review-multi-level').click();assert 'Versatilità Occulta' in T('warlock-versatility-summary').inner_text()
   with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
   assert saved.value.ok;return card['attributes']
  card['name']='Collaudo locale · Warlock Mago Versatilità'
  v=open_warlock_advance(wbase,'cantrip');v.get_by_label('Incantesimo del Warlock da sostituire').select_option('0');v.get_by_label('Nuovo incantesimo del Warlock').select_option('versa-chill')
  assert T('review-multi-level').is_disabled()
  v.get_by_label('Sostituisci Deflagrazione Agonizzante').select_option('devil');assert T('review-multi-level').is_disabled()
  v.get_by_label('Sostituisci Deflagrazione Respingente').select_option('armor')
  a=confirm_warlock_advance();assert a['incantesimi'][0]['nome']=='Tocco Gelido' and a['incantesimi'][1]==wizard_spell and a['suppliche_conosciute']==['devil','armor'] and [r['livello'] for r in a['livelli_classi']]==[4,2],a
  print('WARLOCK VERSATILITY CANTRIP AND REQUIRED INVOCATIONS SAVED',a['suppliche_conosciute'],flush=True)
  pact_fixture={**wbase,'suppliche_conosciute':['ancient-secrets','agonizing'],'incantesimi':[blast,wizard_spell,{'nome':'Trova Famiglio','classe_incantatrice':'warlock','livello_incantesimo':1,'preparato':False,'origine_pattoo':'ritual-free'}]}
  v=open_warlock_advance(pact_fixture,'pact');v.get_by_label('Nuovo Dono del Patto').select_option('chain');assert T('review-multi-level').is_disabled()
  v.get_by_label('Sostituisci Libro degli Antichi Segreti').select_option('investment-chain')
  a=confirm_warlock_advance();assert a['privilegi_classe_gioco']['items']['warlock-pact']==['chain'] and 'warlock-tome-cantrips' not in a['privilegi_classe_gioco']['items'] and a['suppliche_conosciute']==['investment-chain','agonizing'] and a['incantesimi']==[blast,wizard_spell],a
  print('WARLOCK VERSATILITY PACT AND INVOCATIONS SAVED',a['privilegi_classe_gioco']['items'],flush=True)
  arc_fixture={**wbase,'livello':13,'dadi_vita':'11d8 + 2d6','bonus_competenza':'+5','livelli_classi':[{'classe':'Warlock','livello':11,'sottoclasse':'L’Immondo'},{'classe':'Mago','livello':2,'sottoclasse':'Scuola di Invocazione'}],'incantesimi':[blast,wizard_spell,selected_spell('Cerchio di Morte','versa-circle',6)],'privilegi_classe_gioco':{**wbase['privilegi_classe_gioco'],'items':{**wbase['privilegi_classe_gioco']['items'],'arcanum-6':['Cerchio di Morte']}},'risorse_gioco':[{'id':'tf:arcanum-6','nome':'Arcanum Mistico — livello 6','totale':1,'usati':1,'recupero':'lungo'}]}
  v=open_warlock_advance(arc_fixture,'arcanum');v.get_by_label('Livello Arcanum Mistico').select_option('6');v.get_by_label('Incantesimo del Warlock da sostituire').select_option('2');v.get_by_label('Nuovo incantesimo del Warlock').select_option('versa-flesh')
  a=confirm_warlock_advance();assert a['privilegi_classe_gioco']['items']['arcanum-6']==['Carne in Pietra'] and a['incantesimi'][2]['nome']=='Carne in Pietra' and any(r['id']=='tf:arcanum-6' and r['usati']==1 for r in a['risorse_gioco']),a
  print('WARLOCK VERSATILITY ARCANUM SAME LEVEL SPENT POOL PRESERVED',a['privilegi_classe_gioco']['items']['arcanum-6'],flush=True)
  # Thirty-ninth: first Monk unarmored defense cannot stack with
  # secondary Barbarian and is disabled by a shield. Stunning Strike stays
  # on the named creature through end of next turn and consumes actual Ki.
  card['name']='Collaudo locale · Monaco Barbaro Scudo e Stordimento'
  card['attributes']={'classe':'Monaco','sottoclasse':'','livello':7,'livelli_classi':[{'classe':'Monaco','livello':5,'sottoclasse':''},{'classe':'Barbaro','livello':2,'sottoclasse':''}],'regolamento':'2014','for':14,'des':16,'cos':18,'int':12,'sag':16,'car':10,'punti_ferita':'70','pf_attuali':'70','classe_armatura':'16','dadi_vita':'5d8 + 2d12','bonus_competenza':'+3','equipaggiamento':['Scudo'],'equipaggiamento_attivo':{'off':{'card_id':'fixture-shield','name':'Scudo','type':'armor'}}}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  ac=T('character-sheet').locator('header').get_by_text('CA',exact=True).locator('..')
  ac.get_by_text('15',exact=True).wait_for()
  combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('unarmed');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');combat.get_by_role('button',name='REGISTRA ESITO').click()
  combat.locator('label').filter(has_text=re.compile(r'^Colpo')).locator('select').select_option('0');combat.get_by_label('Creatura colpita dal Colpo Stordente').fill('Orco dimostrativo');combat.get_by_label('Esito del tiro salvezza del bersaglio').select_option('failure');combat.get_by_role('button',name='APPLICA COLPO STORDENTE').click()
  assert 'Orco dimostrativo' in T('monk-stunned-targets').inner_text()
  combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('unarmed');combat.get_by_label('Bersaglio stordito').select_option('Orco dimostrativo');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');combat.get_by_role('button',name='REGISTRA ESITO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['classe_armatura']=='16' and a['turno_gioco']['monkStuns']==[{'target':'Orco dimostrativo','expiresRound':2}] and a['turno_gioco']['attacks'][1]['roll']=='advantage' and any(r['id']=='tf:ki' and r['usati']==1 for r in a['risorse_gioco']),a
  T('turn-next-round').click();assert 'Orco dimostrativo' in T('monk-stunned-targets').inner_text()
  T('turn-next-round').click();assert T('monk-stunned-targets').count()==0
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  assert saved.value.ok and not card['attributes']['turno_gioco'].get('monkStuns')
  print('MONK FIRST DEFENSE SHIELD AND STUN DURATION SAVED',card['attributes']['turno_gioco']['round'],flush=True)
  # Fortieth to forty-third: the same saved external stun is matched
  # by actual target in single spells, independent rays, Starry Archer
  # and returned missile, without a manual advantage toggle.
  stunturn={'version':1,'round':2,'action':False,'bonus':False,'reaction':False,'bonusSpell':False,'otherSpell':False,'slotSpell':False,'monkStuns':[{'target':'Orco dimostrativo','expiresRound':2}]}
  monkbase={'classe':'Monaco','sottoclasse':'','livello':7,'regolamento':'2014','for':14,'des':16,'cos':14,'int':16,'sag':16,'car':16,'punti_ferita':'70','pf_attuali':'70','classe_armatura':'16','dadi_vita':'5d8 + 2d6','bonus_competenza':'+3','turno_gioco':stunturn}
  card['name']='Collaudo locale · Monaco Mago Dardo su Stordito'
  card['attributes']={**monkbase,'livelli_classi':[{'classe':'Monaco','livello':5,'sottoclasse':''},{'classe':'Mago','livello':2,'sottoclasse':'Scuola di Invocazione'}],'incantesimi':[selected_spell('Dardo di Fuoco','fixture-foe-fire',0,'wizard')]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards')
  living.get_by_role('button',name='Dardo di Fuoco',exact=False).first.click()
  aug=living.locator('details').filter(has=page.get_by_text(re.compile(r'^Modificatori del tiro per colpire · Bersagli storditi$')));aug.locator('summary').click()
  aug.get_by_role('checkbox',name=re.compile('Registra tiro effettivo')).check();aug.get_by_label('Bersaglio',exact=True).fill('Orco dimostrativo');aug.get_by_label('Primo d20 effettivo').fill('2');aug.get_by_label('Secondo d20').fill('15');aug.get_by_label('CA effettiva bersaglio').fill('16')
  assert 'vantaggio automatico' in aug.inner_text()
  damage=living.locator('details').filter(has=page.get_by_text(re.compile(r'^Calcola danni ·'))).first;damage.locator('summary').click()
  for i,val in enumerate(('4','5')):damage.locator('input[type=number]').nth(i).fill(val)
  living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['lastSpellAugment']['natural']==15 and a['turno_gioco']['lastSpellAugment']['roll']=='advantage' and a['turno_gioco']['lastSpellDamage']['total']==9,a
  print('STUNNED SPELL ATTACK SAVED',a['turno_gioco']['lastSpellAugment'],flush=True)
  next(c for c in catalog['baseSpells'] if c['id']=='reference:versa-blast')['attributes'].update({'gittata':'36 m','attacco_incantesimo':'ranged','tipi_danno':['forza'],'danno_dadi_verificati':{'mode':'attack','count':1,'sides':10,'up':0,'fixed':0,'per':'beam'}})
  card['name']='Collaudo locale · Monaco Warlock Raggi su Stordito'
  card['attributes']={**monkbase,'livelli_classi':[{'classe':'Monaco','livello':5,'sottoclasse':''},{'classe':'Warlock','livello':2,'sottoclasse':'L’Immondo'}],'dadi_vita':'7d8','incantesimi':[blast]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards')
  living.get_by_role('button',name='Deflagrazione Occulta',exact=False).first.click()
  beam=T('eldritch-beams');beam.get_by_role('checkbox',name='Calcola tutti i raggi effettivi').check()
  first=beam.get_by_text('Raggio 1',exact=True).locator('..');second=beam.get_by_text('Raggio 2',exact=True).locator('..')
  for row,targetname in [(first,'Orco dimostrativo'),(second,'Goblin dimostrativo')]:
   row.get_by_label('Bersaglio',exact=True).fill(targetname);row.get_by_label('Distanza (m)').fill('9');row.get_by_label('CA effettiva del bersaglio').fill('15');row.get_by_label('d20',exact=True).fill('2')
  first.get_by_label('Secondo d20').fill('15');first.get_by_label('d10 forza 1').fill('5')
  assert 'vantaggio automatico' in first.inner_text() and second.get_by_label('Secondo d20').count()==0
  living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['lastEldritchBeams'][0]['natural']==15 and a['turno_gioco']['lastEldritchBeams'][1]['natural']==2,a
  print('STUNNED ELDRITCH INDEPENDENT RAYS SAVED',a['turno_gioco']['lastEldritchBeams'],flush=True)
  card['name']='Collaudo locale · Monaco Druido Arciere su Stordito'
  card['attributes']={**monkbase,'classe':'Druido','sottoclasse':'Circolo delle Stelle','livelli_classi':[{'classe':'Druido','livello':2,'sottoclasse':'Circolo delle Stelle'},{'classe':'Monaco','livello':5,'sottoclasse':''}],'dadi_vita':'7d8'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('starry-open').click();T('starry-select-archer').click();T('starry-activate').click()
  for key,val in {'target':'Orco dimostrativo','distance':'18','ac':'14','first':'2'}.items():T('starry-attack-'+key).fill(val)
  T('starry-actual-attack').get_by_label('Secondo d20').fill('15');T('starry-roll-0').fill('6');T('starry-attack-submit').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['lastStarryArcher']['natural']==15 and a['turno_gioco']['lastStarryArcher']['roll']=='advantage',a
  print('STUNNED STARRY ARCHER SAVED',a['turno_gioco']['lastStarryArcher'],flush=True)
  card['name']='Collaudo locale · Monaco Guerriero Deviare su Stordito'
  card['attributes']={**monkbase,'livelli_classi':[{'classe':'Monaco','livello':5,'sottoclasse':''},{'classe':'Guerriero','livello':2,'sottoclasse':''}],'dadi_vita':'5d8 + 2d10'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  T('play-amount').fill('12');T('play-damage').click();T('damage-kind').select_option('ranged-weapon-hit');T('damage-type').select_option('Perforante');T('damage-reaction').select_option('deflect')
  page.get_by_label('Risultato del d10',exact=True).fill('5');page.get_by_role('checkbox',name='Proiettile afferrabile e una mano libera').check();page.get_by_role('checkbox',name='Rilancia il proiettile (1 Ki)').check()
  ret=T('return-missile')
  for label,value in [('Bersaglio del rilancio','Orco dimostrativo'),('Distanza del rilancio (m)','6'),('CA del bersaglio del rilancio','12'),('Primo d20 del rilancio','2'),('Secondo d20 (se necessario)','13')]:ret.get_by_label(label,exact=True).fill(value)
  ret.get_by_label('Tipo di danno del proiettile').select_option('Perforante');ret.get_by_label('Dado Arti Marziali 1 (d6, facoltativo)').fill('5')
  T('apply-resolved-damage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['returnedMissile']['natural']==13 and a['turno_gioco']['returnedMissile']['mode']=='advantage' and a['turno_gioco']['reaction'],a
  print('STUNNED RETURN MISSILE SAVED',a['turno_gioco']['returnedMissile'],flush=True)
  # Forty-fourth: trusted racial base fills a missing value on a
  # valid multiclass sheet; Monk/Barbarian speeds stack and follow equipment.
  card['name']='Collaudo locale · Monaco Barbaro Velocità'
  card['attributes']={'classe':'Monaco','sottoclasse':'Via della Lunga Morte','livello':11,'regolamento':'2014','razza':'Elfo','sottorazza':'Elfo Silvano','livelli_classi':[{'classe':'Monaco','livello':6,'sottoclasse':'Via della Lunga Morte'},{'classe':'Barbaro','livello':5,'sottoclasse':'Cammino del Berserker'}],'for':14,'des':16,'cos':16,'int':12,'sag':16,'car':10,'punti_ferita':'98','pf_attuali':'75','classe_armatura':'16','dadi_vita':'6d8 + 5d12','bonus_competenza':'+4','velocita':''}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  T('complete-sheet-from-manuals').click();T('manual-update-preview').wait_for();assert 'Base importata dal manuale' in T('manual-update-preview').inner_text()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card/manual-completion') and r.request.method=='POST') as saved:T('confirm-manual-update').click()
  assert saved.value.ok and card['attributes']['velocita']=='10,5 m' and card['attributes']['velocita_base_gioco']['origin']=='race'
  speed=T('character-sheet').get_by_text('VELOCITÀ',exact=True).locator('..')
  speed.get_by_text('18 m',exact=True).wait_for()
  page.get_by_text('Movimento e salti',exact=True).click();assert 'Velocità effettiva: 18 m' in T('turn-actions').inner_text()
  print('MULTICLASS BASE SPEED IMPORT AND EFFECTIVE SPEED',speed.inner_text(),flush=True)
  card['attributes']['equipaggiamento_attivo']={'off':{'card_id':'fixture-shield','name':'Scudo','type':'armor'}}
  page.reload();T('character-sheet').wait_for();speed=T('character-sheet').get_by_text('VELOCITÀ',exact=True).locator('..');speed.get_by_text('13,5 m',exact=True).wait_for()
  card['attributes']['equipaggiamento_attivo']={'armor':{'card_id':'fixture-heavy','name':'Armatura di piastre','type':'armor'}}
  page.reload();T('character-sheet').wait_for();speed=T('character-sheet').get_by_text('VELOCITÀ',exact=True).locator('..');speed.get_by_text('10,5 m',exact=True).wait_for()
  card['attributes']['equipaggiamento_attivo']={}
  card['attributes'].update({'livello':14,'livelli_classi':[{'classe':'Monaco','livello':9,'sottoclasse':'Via della Lunga Morte'},{'classe':'Barbaro','livello':5,'sottoclasse':'Cammino del Berserker'}],'dadi_vita':'9d8 + 5d12','bonus_competenza':'+5'})
  page.reload();T('character-sheet').wait_for();T('open-level-up').click();T('multiclass-level-choice').select_option('Monaco');assert not T('review-multi-level').is_disabled(),T('multiclass-level-up').inner_text();T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  assert saved.value.ok and card['attributes']['velocita']=='10,5 m' and [r['livello'] for r in card['attributes']['livelli_classi']]==[10,5]
  speed=T('character-sheet').get_by_text('VELOCITÀ',exact=True).locator('..');speed.get_by_text('19,5 m',exact=True).wait_for()
  print('MOVEMENT BONUSES SHIELD HEAVY AND LEVEL VERIFIED',speed.inner_text(),flush=True)
  # Forty-fifth: forge exact race then subrace, preserve a manually
  # entered speed even when a reference is reapplied, persist provenance.
  card['name']='Collaudo locale · Monaco Barbaro Razza e Sottorazza'
  card['attributes'].update({'razza':'','sottorazza':'','velocita':''});card['attributes'].pop('velocita_base_gioco',None)
  card['reference_ids']=[];card['source_refs']=[];card['rule_sources']=[]
  page.goto(origin+'/carta/fixture-card/modifica');T('attr-velocita').wait_for()
  T('reference-search').fill('Elfo');T('apply-reference-fixture-elf').click();expect(T('attr-velocita')).to_have_value('9 m')
  T('reference-search').fill('Elfo Silvano');T('apply-reference-fixture-wood-elf').click();expect(T('attr-sottorazza')).to_have_value('Elfo Silvano');expect(T('attr-velocita')).to_have_value('10,5 m')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('save-btn').click()
  assert saved.value.ok and card['attributes']['velocita_base_gioco']['reference_id']=='fixture-wood-elf' and card['attributes']['velocita']=='10,5 m'
  page.goto(origin+'/carta/fixture-card/modifica');T('attr-velocita').wait_for();T('attr-velocita').fill('12 m')
  T('reference-search').fill('Elfo Silvano');T('apply-reference-fixture-wood-elf').click();expect(T('attr-velocita')).to_have_value('12 m')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('save-btn').click()
  assert saved.value.ok and card['attributes']['velocita_base_gioco']=={'version':1,'origin':'entered'} and card['attributes']['velocita']=='12 m'
  print('RACE AND SUBRACE REFERENCE AND MANUAL BASE SAVED',card['attributes']['velocita_base_gioco'],flush=True)
  # Forty-sixth: a named stunned creature automatically fails a verified Dexterity save, other targets remain manual.
  sacred=next(c for c in catalog['baseSpells'] if c['id']=='reference:style-sacred')
  sacred['attributes'].update({'tiro_salvezza':'Destrezza','richiede_tiro_salvezza':True,'tipi_danno':['radioso'],'danno_dadi_verificati':{'mode':'save','count':1,'sides':8,'up':0,'fixed':0,'saveSuccess':'none'}})
  card['name']='Collaudo locale · Monaco Chierico TS su Stordito'
  card['attributes']={**monkbase,'livelli_classi':[{'classe':'Monaco','livello':5,'sottoclasse':'Via della Lunga Morte'},{'classe':'Chierico','livello':2,'sottoclasse':'Dominio della Luce'}],'sottoclasse':'Via della Lunga Morte','dadi_vita':'7d8','incantesimi':[selected_spell('Fiamma Sacra','style-sacred',0,'cleric')]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Fiamma Sacra',exact=False).first.click()
  damage=living.locator('details').filter(has=page.get_by_text(re.compile(r'^Calcola danni ·'))).first;damage.locator('summary').click();stun=T('monk-stunned-save')
  stun.get_by_label('Bersaglio stordito del tiro salvezza').select_option('Orco dimostrativo');assert 'fallito automaticamente' in stun.inner_text() and damage.get_by_label('Esito al tavolo').count()==0
  assert damage.locator('input[type=number]').count()==2
  for i,val in enumerate(('5','6')):damage.locator('input[type=number]').nth(i).fill(val)
  living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  result=card['attributes']['turno_gioco']['lastSpellDamage'];assert saved.value.ok and result['total']==11 and result['outcome']=='failure' and result['monkStunnedSave']['target']=='Orco dimostrativo',result
  print('STUNNED DEX SAVE DAMAGE AUTOMATIC SAVED',result['monkStunnedSave'],flush=True)
  # Forty-seventh: a named stunned hit automatically fails a Strength maneuver save.
  catalog['subclasses'].append({'name':'Maestro di Battaglia','parent':'Guerriero','source':src,'id':'fixture-battle-master','progression':[{'level':3,'label':'Superiorità in Combattimento'}]})
  mixedfighter={**monkbase,'classe':'Guerriero','livello':8,'sottoclasse':'Maestro di Battaglia','livelli_classi':[{'classe':'Guerriero','livello':3,'sottoclasse':'Maestro di Battaglia'},{'classe':'Monaco','livello':5,'sottoclasse':'Via della Lunga Morte'}],'dadi_vita':'3d10 + 5d8','equipaggiamento':['Stocco'],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'battle-maneuvers':['trip','push','disarm']},'short':False,'long':False}}
  card['name']='Collaudo locale · Monaco Maestro di Battaglia su Stordito';card['attributes']=mixedfighter
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('fixture-rapier');combat.get_by_label('Bersaglio stordito').select_option('Orco dimostrativo');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');combat.get_by_role('button',name='REGISTRA ESITO').click()
  battle=T('battle-master-panel');battle.locator('label').filter(has_text=re.compile(r'^Manovra')).locator('select').first.select_option('trip');battle.get_by_label('Dado 1 · d8').fill('6');battle.get_by_label('Taglia bersaglio').select_option('medium');T('maneuver-stunned-save').wait_for();assert 'fallito automaticamente' in T('maneuver-stunned-save').inner_text() and battle.get_by_label('Esito del tiro salvezza').count()==0
  battle.get_by_role('button',name='APPLICA MANOVRA').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  row=card['attributes']['turno_gioco']['attacks'][0]['maneuver'];assert saved.value.ok and row['outcome']=='Prono' and row['monkStunnedSave']['target']=='Orco dimostrativo' and row['save']=='failure',row
  print('STUNNED STRENGTH MANEUVER AUTOMATIC SAVED',row,flush=True)
  # Forty-eighth: Piercing arrow makes only the actual stunned target fail automatically.
  catalog['subclasses'].append({'name':'Arciere Arcano','parent':'Guerriero','source':src,'id':'fixture-arcane-archer','progression':[{'level':3,'label':'Tiro Arcano'},{'level':7,'label':'Tiro Curvo'}]})
  catalog['weapons'].append({'id':'fixture-bow','name':'Arco Lungo','source':src,'category':'guerra_distanza','damageDice':'1d8','damageType':'perforante','properties':'Munizioni, Due Mani'})
  card['name']='Collaudo locale · Monaco Arciere Arcano TS su Stordito';card['attributes']={**monkbase,'classe':'Guerriero','sottoclasse':'Arciere Arcano','livello':12,'livelli_classi':[{'classe':'Guerriero','livello':7,'sottoclasse':'Arciere Arcano'},{'classe':'Monaco','livello':5,'sottoclasse':'Via della Lunga Morte'}],'dadi_vita':'7d10 + 5d8','bonus_competenza':'+4','equipaggiamento':['Arco Lungo'],'arciere_arcano_gioco':{'version':1,'used':0,'learned':['piercing','seeking'],'skill':'Arcano','cantrip':'Prestidigitazione','effects':[]}}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();arc=T('arcane-archer');panel=arc.locator('details').filter(has_text='Freccia senza tiro per colpire');panel.locator('summary').click();panel.locator('label').filter(has_text=re.compile(r'^Tiro')).locator('select').first.select_option('piercing');panel.locator('label').filter(has_text=re.compile(r'^Arco')).locator('select').first.select_option('fixture-bow');panel.get_by_role('button',name='AGGIUNGI CREATURA').click();panel.get_by_role('button',name='AGGIUNGI CREATURA').click()
  panel.get_by_label('Creatura',exact=True).nth(0).fill('Orco dimostrativo');panel.get_by_label('Creatura',exact=True).nth(1).fill('Goblin dimostrativo');panel.get_by_label('Nella linea').nth(0).check();panel.get_by_label('Nella linea').nth(1).check();assert T('arcane-stunned-save').count()==1 and panel.get_by_label('Totale TS Destrezza').count()==1
  panel.get_by_label('Totale TS Destrezza').fill('22');panel.get_by_label('d8 1',exact=True).fill('5');panel.get_by_label('d6 1',exact=True).fill('4');panel.get_by_role('button',name='LANCIA FRECCIA').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  results=card['attributes']['arciere_arcano_gioco']['lastShot']['results'];assert saved.value.ok and results[0]['damage']==12 and results[0]['save'] is None and results[0]['monkStunnedSave']['target']=='Orco dimostrativo' and results[1]['damage']==6 and results[1]['save']==22,results
  print('ARCANE PIERCING INDEPENDENT STUNNED AND NORMAL SAVES SAVED',results,flush=True)
  # Forty-ninth: the same class and equipment speed is halved after every
  # additive bonus at exhaustion 2, restored by actual long-rest recovery,
  # and zero movement prevents a manually overreported jump at level 5.
  card['name']='Collaudo locale · Monaco Barbaro Indebolimento';card['attributes']={'classe':'Monaco','sottoclasse':'Via della Lunga Morte','livello':11,'regolamento':'2014','razza':'Elfo','sottorazza':'Elfo Silvano','livelli_classi':[{'classe':'Monaco','livello':6,'sottoclasse':'Via della Lunga Morte'},{'classe':'Barbaro','livello':5,'sottoclasse':'Cammino del Berserker'}],'for':14,'des':16,'cos':16,'int':12,'sag':16,'car':10,'punti_ferita':'98','pf_attuali':'75','classe_armatura':'16','dadi_vita':'6d8 + 5d12','bonus_competenza':'+4','velocita':'10,5 m','velocita_base_gioco':{'version':1,'origin':'race','reference_id':'fixture-wood-elf'},'indebolimento':'2'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();page.get_by_text('Movimento e salti',exact=True).click();assert 'Velocità effettiva: 9 m' in T('movement-restricted').inner_text()
  card['attributes']['equipaggiamento_attivo']={'off':{'card_id':'fixture-shield','name':'Scudo','type':'armor'}}
  page.reload();T('character-sheet').wait_for();page.get_by_text('Movimento e salti',exact=True).click();page.wait_for_function("document.querySelector('[data-testid=movement-restricted]')?.innerText.includes('Velocità effettiva: 6.75 m')")
  card['attributes']['equipaggiamento_attivo']={};page.reload();T('character-sheet').wait_for();T('play-tab-rest').click();T('play-long-rest').click();page.get_by_role('checkbox',name=re.compile('Ho mangiato e bevuto')).check();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  assert saved.value.ok and str(card['attributes']['indebolimento'])=='1' and card['attributes']['velocita']=='10,5 m'
  page.reload();T('character-sheet').wait_for();page.get_by_text('Movimento e salti',exact=True).click();T('turn-actions').get_by_text(re.compile(r'^Velocità effettiva: 18 m')).wait_for()
  card['attributes'].update({'indebolimento':'5','livello':14,'livelli_classi':[{'classe':'Monaco','livello':9,'sottoclasse':'Via della Lunga Morte'},{'classe':'Barbaro','livello':5,'sottoclasse':'Cammino del Berserker'}],'dadi_vita':'9d8 + 5d12','bonus_competenza':'+5'})
  page.reload();T('character-sheet').wait_for();page.get_by_text('Movimento e salti',exact=True).click();assert 'Velocità effettiva: 0 m' in T('movement-restricted').inner_text()
  T('turn-actions').get_by_label('Rincorsa (m)').fill('3');T('turn-actions').get_by_label('Movimento rimasto (m)').fill('9');assert 'Salto massimo: 0 m' in T('turn-actions').inner_text() and 'Non disponibile nello stato attuale' in T('monk-surface').inner_text()
  print('EXHAUSTION SPEED HALF SHIELD REST AND ZERO VERIFIED',T('movement-restricted').inner_text(),flush=True)
  # Fiftieth: level-three exhaustion needs two actual d20s against another creature,
  # but cancels the named stunned target's automatic advantage.
  card['name']='Collaudo locale · Monaco Mago Indebolimento e Attacchi';card['attributes']={**monkbase,'indebolimento':'3','livelli_classi':[{'classe':'Monaco','livello':5,'sottoclasse':'Via della Lunga Morte'},{'classe':'Mago','livello':2,'sottoclasse':'Scuola di Invocazione'}],'sottoclasse':'Via della Lunga Morte','incantesimi':[selected_spell('Dardo di Fuoco','fixture-foe-fire',0,'wizard')]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Dardo di Fuoco',exact=False).first.click();aug=living.locator('details').filter(has=page.get_by_text(re.compile(r'^Modificatori del tiro per colpire · Bersagli storditi$')));aug.locator('summary').click();aug.get_by_role('checkbox',name=re.compile('Registra tiro effettivo')).check();aug.get_by_label('Bersaglio',exact=True).fill('Goblin dimostrativo');aug.get_by_label('Primo d20 effettivo').fill('18');aug.get_by_label('Secondo d20').fill('2');aug.get_by_label('CA effettiva bersaglio').fill('16');assert 'Indebolimento: svantaggio automatico' in aug.inner_text()
  living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  row=card['attributes']['turno_gioco']['lastSpellAugment'];assert saved.value.ok and row['natural']==2 and row['roll']=='disadvantage' and row['outcome']=='miss',row
  card['attributes']={**monkbase,'indebolimento':'3','livelli_classi':[{'classe':'Monaco','livello':5,'sottoclasse':'Via della Lunga Morte'},{'classe':'Mago','livello':2,'sottoclasse':'Scuola di Invocazione'}],'sottoclasse':'Via della Lunga Morte','incantesimi':[selected_spell('Dardo di Fuoco','fixture-foe-fire',0,'wizard')]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Dardo di Fuoco',exact=False).first.click();aug=living.locator('details').filter(has=page.get_by_text(re.compile(r'^Modificatori del tiro per colpire · Bersagli storditi$')));aug.locator('summary').click();aug.get_by_role('checkbox',name=re.compile('Registra tiro effettivo')).check();aug.get_by_label('Bersaglio',exact=True).fill('Orco dimostrativo');aug.get_by_label('Primo d20 effettivo').fill('18');aug.get_by_label('CA effettiva bersaglio').fill('16');assert aug.get_by_label('Secondo d20').count()==0
  damage=living.locator('details').filter(has=page.get_by_text(re.compile(r'^Calcola danni ·'))).first;damage.locator('summary').click()
  for i,val in enumerate(('4','5')):damage.locator('input[type=number]').nth(i).fill(val)
  living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  row=card['attributes']['turno_gioco']['lastSpellAugment'];assert saved.value.ok and row['natural']==18 and row['roll']=='normal' and row['exhaustionDisadvantage']==True and card['attributes']['turno_gioco']['lastSpellDamage']['total']==9,row
  print('EXHAUSTION ATTACK DISADVANTAGE AND STUN CANCELLATION SAVED',row,flush=True)
  # Fifty-first: actual Frenzy ending crosses exhaustion 4, caps effective HP
  # but retains the odd normal max, then actual long rest restores it exactly.
  card['name']='Collaudo locale · Monaco Berserker Indebolimento e PF';card['attributes']={'classe':'Barbaro','sottoclasse':'Cammino del Berserker','livello':8,'regolamento':'2014','livelli_classi':[{'classe':'Barbaro','livello':3,'sottoclasse':'Cammino del Berserker'},{'classe':'Monaco','livello':5,'sottoclasse':'Via della Lunga Morte'}],'for':16,'des':16,'cos':16,'int':12,'sag':16,'car':10,'punti_ferita':'71','pf_attuali':'60','classe_armatura':'16','dadi_vita':'3d12 + 5d8','bonus_competenza':'+3','velocita':'9 m','indebolimento':'3'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('class-open-rage').click();T('class-feature-rage').get_by_role('checkbox',name=re.compile('Entra in Frenesia')).check();T('class-use-rage').click();T('turn-next-round').click()
  # If the turn kept Rage active (e.g. another feature maintained it), end it explicitly.
  end=T('class-feature-rage').get_by_role('button',name=re.compile('TERMINA'))
  if end.count() and end.first.is_enabled():end.first.click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['indebolimento']=='4' and a['punti_ferita']=='71' and a['pf_attuali']=='35' and a['pf_massimi_base_gioco']=={'version':1,'origin':'normal-max'},a
  T('character-sheet').locator('header').get_by_text('PF',exact=True).locator('..').get_by_text('35',exact=True).wait_for()
  T('play-tab-rest').click();T('play-long-rest').click();page.get_by_role('checkbox',name=re.compile('Ho mangiato e bevuto')).check();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['indebolimento']=='3' and a['punti_ferita']=='71' and a['pf_attuali']=='71',a
  T('character-sheet').locator('header').get_by_text('PF',exact=True).locator('..').get_by_text('71',exact=True).wait_for()
  print('EXHAUSTION HIT POINT MAXIMUM PRESERVED AND RESTORED',a['pf_massimi_base_gioco'],a['punti_ferita'],a['pf_attuali'],flush=True)
  # Fifty-second: Second Wind heals only to the effective cap, preserving the normal base.
  card['name']='Collaudo locale · Guerriero con limite PF';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':5,'regolamento':'2014','for':16,'des':14,'cos':14,'int':10,'sag':10,'car':10,'punti_ferita':'55','pf_attuali':'20','classe_armatura':'16','dadi_vita':'5d10','bonus_competenza':'+3','velocita':'9 m','indebolimento':'4','pf_massimi_base_gioco':{'version':1,'origin':'normal-max'}}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('class-open-second-wind').click();T('class-feature-second-wind').locator('input[type=number]').fill('10');T('class-use-second-wind').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['punti_ferita']=='55' and a['pf_attuali']=='27',a
  T('character-sheet').locator('header').get_by_text('PF',exact=True).locator('..').get_by_text('27',exact=True).wait_for()
  print('EXHAUSTION DIRECT CLASS HEAL CAPPED',a['punti_ferita'],a['pf_attuali'],flush=True)
  # Fifty-third: racial Wood Elf feat gained at an actual fighter level-up,
  # its druid cantrip remains independent from the two fixed free spell pools.
  for rid,name,level,duration,concentration,school,classes in [('wood-long','Passo Veloce',1,'1 ora','No','Trasmutazione',['druid','ranger','wizard','bard']),('wood-trace','Passare Senza Tracce',2,'1 ora','Sì','Abiurazione',['druid','ranger']),('drow-lev','Levitazione',2,'10 minuti','Sì','Trasmutazione',['wizard']),('drow-disp','Dissolvi Magie',3,'Istantanea','No','Abiurazione',['druid','wizard'])]:
   catalog['baseSpells'].append({'id':'reference:'+rid,'reference_ids':[rid],'referenceOnly':True,'type':'spell','name':name,'source':src,'attributes':{'livello':level,'tempo_lancio':'1 azione','durata':duration,'concentrazione':concentration,'scuola':school,'gittata':'Contatto' if rid=='wood-long' else 'Incantatore' if rid=='wood-trace' else '18 m'}})
   catalog['baseSpellAccess'].append({'name':name,'spellLevel':level,'classes':classes,'coreIndexed':True})
  catalog.setdefault('feats',[]).extend([{'id':'feat-wood-magic','name':'Magia Degli Elfi Dei Boschi','source':src},{'id':'feat-drow-magic','name':'Alta Magia Drow','source':src}])
  card['name']='Collaudo locale · Elfo Silvano multiclasse';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':4,'livelli_classi':[{'classe':'Guerriero','livello':3,'sottoclasse':'Campione'},{'classe':'Ladro','livello':1,'sottoclasse':''}],'regolamento':'2014','razza':'Elfo Silvano','for':16,'des':16,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'38','pf_attuali':'38','classe_armatura':'16','dadi_vita':'3d10 + 1d8','bonus_competenza':'+2','velocita':'10,5 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('open-level-up').click();T('multiclass-level-choice').select_option('Guerriero');T('ability-advance-mode').select_option('feat');T('ability-advance-feat').select_option('feat-wood-magic');T('wood-elf-cantrip').select_option('formula-guidance');T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['talenti'][0]['automazione']=='wood-elf-magic' and a['talenti'][0]['trucchetti_talento'][0]['id']=='formula-guidance' and not a.get('incantesimi'),a
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Passo Veloce',exact=False).first.click();T('racial-magic-cast').wait_for();T('travel-spell-targets').get_by_role('checkbox',name='Te stesso').check();living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click()
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Passare Senza Tracce',exact=False).first.click();T('travel-spell-targets').get_by_role('checkbox',name='Te stesso').check();living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and not a.get('slot_incantesimi') and a['turno_gioco']['lastRacialMagic']['ability']=='sag' and {r['id']:r['usati'] for r in a['risorse_gioco'] if r['id'].startswith('tf:wood-')}=={'tf:wood-longstrider':1,'tf:wood-pass-without-trace':1},a
  assert any(r['name']=='Passare Senza Tracce' and r['concentration'] for r in a['effetti_attivi']),a['effetti_attivi']
  assert all(r['travel_spell']['targets'][0]['self'] for r in a['effetti_attivi'] if r['name'] in ('Passo Veloce','Passare Senza Tracce')),a['effetti_attivi']
  T('play-tab-combat').click();page.get_by_text('Movimento e salti',exact=True).click();expect(T('travel-speed')).to_contain_text('13.5 m')
  page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('skill');page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Furtività');page.get_by_label('Risultato naturale del d20',exact=True).fill('10');assert 'Passare Senza Tracce +10' in T('check-result').inner_text() and 'Passare Senza Tracce +10' in T('passive-check').inner_text()
  print('WOOD ELF MAGIC LEVEL UP, SPEED, STEALTH AND SEPARATE CASTS SAVED',a['talenti'],a['turno_gioco']['lastRacialMagic'],flush=True)
  # Fifty-fourth: Drow detect magic and Magic Initiate overlap but have
  # independent cast sources; the at-will use never consumes the daily pool.
  card['name']='Collaudo locale · Drow due fonti';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':6,'regolamento':'2014','razza':'Elfo','sottorazza':'Drow','for':16,'des':14,'cos':14,'int':16,'sag':12,'car':18,'punti_ferita':'50','pf_attuali':'50','classe_armatura':'16','dadi_vita':'6d10','bonus_competenza':'+3','velocita':'9 m','talenti':['Alta Magia Drow',{'nome':'Iniziato alla Magia','classe_talento':'wizard','incantesimo_talento':{'id':'scribe-detect','name':'Individuazione del Magico','level':1},'trucchetti_talento':[{'id':'formula-hand','name':'Mano Magica','level':0},{'id':'formula-ray','name':'Raggio di Gelo','level':0}]}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Individuazione del Magico',exact=False).first.click();T('free-spell-source').select_option('drow-detect-magic');living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['lastRacialMagic']['ability']=='car' and not any(r['id']=='tf:magic-initiate' and r['usati'] for r in a.get('risorse_gioco',[])),a
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Individuazione del Magico',exact=False).first.click();T('free-spell-source').select_option('magic-initiate');living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and not a.get('slot_incantesimi') and any(r['id']=='tf:magic-initiate' and r['usati']==1 for r in a['risorse_gioco']) and not any(r['id']=='tf:drow-detect-magic' for r in a['risorse_gioco']),a
  print('DROW MAGIC AT WILL AND SEPARATE MAGIC INITIATE SOURCE SAVED',a['risorse_gioco'],flush=True)
  # Fifty-fifth: a normal class uses its actual 2nd-level slot for two
  # touched targets; the next ally-only trace never boosts the caster.
  card['name']='Collaudo locale · Druido bersagli movimento';card['attributes']={'classe':'Druido','sottoclasse':'Circolo delle Stelle','livello':5,'regolamento':'2014','for':12,'des':14,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'40','pf_attuali':'40','classe_armatura':'14','dadi_vita':'5d8','bonus_competenza':'+3','velocita':'9 m','incantesimi':[{'nome':'Passo Veloce','reference_id':'wood-long','classe_incantatrice':'druid','livello_incantesimo':1,'preparato':True},{'nome':'Passare Senza Tracce','reference_id':'wood-trace','classe_incantatrice':'druid','livello_incantesimo':2,'preparato':True}],'slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'},{'livello':2,'totale':3,'usati':0,'recupero':'lungo'},{'livello':3,'totale':2,'usati':0,'recupero':'lungo'}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Passo Veloce',exact=False).first.click();living.get_by_label('Slot da consumare').select_option('1');targets=T('travel-spell-targets');targets.get_by_role('checkbox',name='Te stesso').check();targets.get_by_role('button',name='AGGIUNGI CREATURA').click();targets.get_by_label('Creatura 2',exact=True).fill('Alleato dimostrativo');targets.get_by_role('checkbox',name='Creatura toccata').check();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Passare Senza Tracce',exact=False).first.click();targets=T('travel-spell-targets');targets.get_by_role('button',name='AGGIUNGI CREATURA').click();targets.get_by_label('Creatura 1',exact=True).fill('Alleato dimostrativo');targets.get_by_label('Distanza (m)',exact=True).fill('10');assert living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).is_disabled();targets.get_by_label('Distanza (m)',exact=True).fill('6');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['slot_incantesimi'][1]['usati']==2 and a['slot_incantesimi'][0]['usati']==0,a
  byname={r['name']:r for r in a['effetti_attivi']};assert byname['Passo Veloce']['travel_spell']['slotLevel']==2 and len(byname['Passo Veloce']['travel_spell']['targets'])==2 and byname['Passare Senza Tracce']['travel_spell']['targets']==[{'self':False,'name':'Alleato dimostrativo','distance':6}],byname
  T('play-tab-combat').click();page.get_by_text('Movimento e salti',exact=True).click();expect(T('travel-speed')).to_contain_text('12 m');page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('skill');page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Furtività');page.get_by_label('Risultato naturale del d20',exact=True).fill('10');assert 'Passare Senza Tracce +10' not in T('check-result').inner_text() and 'Passare Senza Tracce +10' not in T('passive-check').inner_text()
  print('TRAVEL SPELL REAL TARGETS AND UPCAST SAVED', {k:v['travel_spell'] for k,v in byname.items()},flush=True)
  # Fifty-sixth: Wood Elf Guida gives one actual d4 on an ability check,
  # then Resistance is used on its own actual concentration saving throw.
  guide=next(c for c in catalog['baseSpells'] if c['id']=='reference:formula-guidance');guide.update({'type':'spell','referenceOnly':True});guide['attributes'].update({'livello':0,'gittata':'Contatto','durata':'Concentrazione, fino a 1 minuto','tempo_lancio':'1 azione','concentrazione':'Sì','scuola':'Divinazione'})
  catalog['baseSpells'].append({'id':'reference:support-resistance','reference_ids':['support-resistance'],'referenceOnly':True,'type':'spell','name':'Resistenza','source':src,'attributes':{'livello':0,'tempo_lancio':'1 azione','gittata':'Contatto','durata':'Concentrazione, fino a 1 minuto','concentrazione':'Sì','scuola':'Abiurazione'}})
  catalog['baseSpellAccess'].append({'name':'Resistenza','spellLevel':0,'classes':['druid','cleric'],'coreIndexed':True})
  card['name']='Collaudo locale · Druido Elfo Silvano Guida e Resistenza';card['attributes']={'classe':'Druido','sottoclasse':'Circolo delle Stelle','livello':5,'regolamento':'2014','razza':'Elfo Silvano','for':12,'des':14,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'40','pf_attuali':'40','classe_armatura':'14','dadi_vita':'5d8','bonus_competenza':'+3','velocita':'10,5 m','talenti':[{'nome':'Magia Degli Elfi Dei Boschi','automazione':'wood-elf-magic','classe_talento':'druid','trucchetti_talento':[{'id':'formula-guidance','name':'Guida','level':0}]}],'incantesimi':[{'nome':'Resistenza','reference_id':'support-resistance','classe_incantatrice':'druid','livello_incantesimo':0,'preparato':True}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Guida',exact=False).first.click();T('support-die-targets').get_by_role('checkbox',name='Te stesso').check();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  T('play-tab-combat').click();page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('skill');page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Furtività');page.get_by_label('Risultato naturale del d20',exact=True).fill('9');page.get_by_label('Guida · d4 facoltativo',exact=True).fill('4');assert 'Guida +4' in T('check-result').inner_text();page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  assert saved.value.ok and not card['attributes'].get('effetti_attivi'),card['attributes']
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Resistenza',exact=False).first.click();T('support-die-targets').get_by_role('checkbox',name='Te stesso').check();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  T('play-tab-combat').click();T('play-amount').fill('5');T('play-damage').click();concentration=page.get_by_role('region',name='Prova di concentrazione');concentration.get_by_label('d20 concentrazione').fill('6');concentration.get_by_label('Resistenza · d4 facoltativo',exact=True).fill('3');assert 'Totale 11' in concentration.inner_text() and 'Incantesimo consumato' in concentration.inner_text();concentration.get_by_role('button',name='REGISTRA TIRO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='35' and not a.get('effetti_attivi') and not a.get('prove_concentrazione'),a
  print('GUIDANCE AND RESISTANCE ACTUAL D4 CONSUME AND CONCENTRATION SAVED',a['pf_attuali'],a.get('effetti_attivi'),flush=True)
  # Fifty-seventh: the 2014 barbarian capstone applies only at its real twentieth level.
  card['name']='Collaudo locale · Barbaro Campione Primordiale';card['attributes']={'classe':'Barbaro','sottoclasse':'Cammino del Berserker','livello':19,'regolamento':'2014','for':'20','des':'14','cos':'20','int':'10','sag':'12','car':'10','punti_ferita':'220','pf_attuali':'200','classe_armatura':'17','dadi_vita':'19d12','bonus_competenza':'+6','velocita':'9 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('open-level-up').click();T('level-up-hp-mode').select_option('fixed');expect(T('level-up-hp-total')).to_contain_text('272');T('review-level-up').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-level-up').click()
  a=card['attributes'];assert saved.value.ok and str(a['livello'])=='20' and str(a['for'])=='24' and str(a['cos'])=='24' and str(a['punti_ferita'])=='272' and str(a['pf_attuali'])=='252',a
  print('PRIMAL CHAMPION REAL LEVEL ADVANCEMENT SAVED',a['campione_primordiale_gioco'],a['punti_ferita'],a['pf_attuali'],flush=True)
  # Fifty-eighth: Cleric level, not total multiclass level, drives Destroy Undead.
  card['name']='Collaudo locale · Chierico multiclasse Scacciare Non Morti';card['attributes']={'classe':'Chierico','sottoclasse':'Dominio della Vita','livello':13,'livelli_classi':[{'classe':'Chierico','livello':5,'sottoclasse':'Dominio della Vita'},{'classe':'Guerriero','livello':8,'sottoclasse':'Campione'}],'regolamento':'2014','for':16,'des':14,'cos':14,'int':12,'sag':16,'car':14,'punti_ferita':'100','pf_attuali':'100','classe_armatura':'18','dadi_vita':'5d8 + 8d10','bonus_competenza':'+5','velocita':'9 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();panel=T('turn-undead-panel');expect(panel).to_contain_text('CD 16');expect(T('destroy-undead-threshold')).to_contain_text('1/2');T('class-open-channel').click()
  for i,name,gs in [(1,'Scheletro dimostrativo','1/2'),(2,'Spettro dimostrativo','1')]:
   panel.get_by_role('button',name='AGGIUNGI NON MORTO').click();panel.get_by_label(f'Non morto {i}',exact=True).fill(name);panel.get_by_label('Distanza (m)',exact=True).nth(i-1).fill('6');panel.get_by_role('checkbox',name='Può vederti o sentirti').nth(i-1).check();panel.get_by_label('Totale TS Saggezza',exact=True).nth(i-1).fill('15');panel.get_by_label('GS del non morto',exact=False).nth(i-1).select_option(gs)
  panel.get_by_role('button',name='SCACCIA NON MORTI').click();expect(T('turn-undead-results')).to_contain_text('Scheletro dimostrativo: Distrutto');expect(T('turn-undead-results')).to_contain_text('Spettro dimostrativo: Scacciato')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];state=a['scacciare_non_morti_gioco'];assert saved.value.ok and state['last']['dc']==16 and state['last']['destroyThreshold']==0.5 and state['turned']==[{'name':'Spettro dimostrativo','remaining':10}] and a['turno_gioco']['action'],a
  T('turn-next-round').click();expect(panel).to_contain_text('Spettro dimostrativo · 9 round');panel.get_by_label('Danno effettivamente subito',exact=False).fill('1');panel.get_by_role('button',name='REGISTRA DANNO E TERMINA').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and not a['scacciare_non_morti_gioco']['turned'] and a['scacciare_non_morti_gioco']['lastEnd']['damage']==1,a
  print('TURN UNDEAD REAL CLASS LEVEL AND DAMAGE EXPIRY SAVED',a['scacciare_non_morti_gioco'],flush=True)
  # Fifty-ninth: Paladin base feature reserves and duration remain class-specific.
  card['name']='Collaudo locale · Paladino multiclasse Percezione del Divino';card['attributes']={'classe':'Paladino','sottoclasse':'Giuramento di Dedizione','livello':11,'livelli_classi':[{'classe':'Paladino','livello':3,'sottoclasse':'Giuramento di Dedizione'},{'classe':'Guerriero','livello':8,'sottoclasse':'Campione'}],'regolamento':'2014','for':16,'des':14,'cos':14,'int':12,'sag':12,'car':16,'punti_ferita':'95','pf_attuali':'95','classe_armatura':'18','dadi_vita':'11d10','bonus_competenza':'+4','velocita':'9 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();panel=T('class-feature-divine-sense');expect(T('class-pool-divine-sense')).to_have_text('4/4');T('class-use-divine-sense').click();expect(T('class-pool-divine-sense')).to_have_text('3/4');expect(panel).to_contain_text('2 round rimanenti')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['privilegi_classe_gioco']['active']['divine-sense']['rounds']==2 and a['turno_gioco']['action'],a
  T('turn-next-round').click();expect(panel).to_contain_text('1 round rimanenti');T('turn-next-round').click();expect(panel).not_to_contain_text('round rimanenti')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and 'divine-sense' not in a['privilegi_classe_gioco']['active'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:divine-sense')['usati']==1,a
  print('DIVINE SENSE REAL ACTION POOL AND TWO TURNS SAVED',a['risorse_gioco'],flush=True)
  # Sixtieth: a Paladin 2 / Fighter 8 spends 5 points per real affliction,
  # not per total character level; unrelated conditions and current HP remain.
  card['name']='Collaudo locale · Paladino multiclasse Imposizione delle Mani';card['attributes']={'classe':'Paladino','livello':10,'livelli_classi':[{'classe':'Paladino','livello':2,'sottoclasse':''},{'classe':'Guerriero','livello':8,'sottoclasse':'Campione'}],'regolamento':'2014','razza':'Umano','for':16,'des':14,'cos':14,'int':12,'sag':12,'car':16,'punti_ferita':'95','pf_attuali':'70','classe_armatura':'18','dadi_vita':'10d10','bonus_competenza':'+4','velocita':'9 m','effetti_attivi':[{'id':i,'name':n,'kind':'condition','mode':'manual','concentration':False,'remaining_rounds':None,'note':'','duration_label':''} for i,n in [('fixture-disease','Malattia: febbre'),('fixture-poison','Avvelenato'),('fixture-fear','Spaventato')]]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();expect(T('class-pool-lay')).to_have_text('10/10');T('class-open-lay').click();lay=T('lay-on-hands-inputs');lay.get_by_role('combobox').first.select_option('cure');lay.get_by_role('checkbox',name='Malattia: febbre · 5 punti').check();lay.get_by_role('checkbox',name='Avvelenato · 5 punti').check();expect(T('lay-cure-cost')).to_have_text('Costo: 10 punti della riserva.');T('class-use-lay').click();expect(T('class-pool-lay')).to_have_text('0/10');expect(T('lay-last-result')).to_contain_text('Malattia: febbre, Avvelenato')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='70' and [r['id'] for r in a['effetti_attivi']]==['fixture-fear'] and a['ultimo_imposizione_mani_gioco']['points']==10 and a['turno_gioco']['action'],a
  print('LAY ON HANDS DISEASE AND POISON CURE, POOL AND ACTION SAVED',a['ultimo_imposizione_mani_gioco'],flush=True)
  # Sixty-first: actual Ranger class level 8 ignores only thorn traversal damage.
  card['name']='Collaudo locale · Esploratore multiclasse Andatura sul Territorio';card['attributes']={'classe':'Ranger','sottoclasse':'Cacciatore','livello':10,'livelli_classi':[{'classe':'Ranger','livello':8,'sottoclasse':'Cacciatore'},{'classe':'Guerriero','livello':2,'sottoclasse':''}],'regolamento':'2014','razza':'Umano','for':14,'des':16,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'95','pf_attuali':'70','classe_armatura':'15','dadi_vita':'10d10','bonus_competenza':'+4','velocita':'9 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-amount').fill('5');T('play-damage').click();T('damage-type').select_option('Perforante');page.get_by_role('checkbox',name='Danno provocato soltanto dall’attraversamento di piante non magiche').check();expect(page.get_by_text('0 danni effettivi · Andatura sul Territorio: nessun danno dalle piante non magiche attraversate.',exact=True)).to_be_visible();T('apply-resolved-damage').click()
  T('play-amount').fill('5');T('play-damage').click();T('damage-type').select_option('Perforante');page.get_by_role('checkbox',name='Danno provocato soltanto dall’attraversamento di piante non magiche').uncheck();T('apply-resolved-damage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='65',a
  print('RANGER LAND STRIDE THORN TRAVERSAL IMMUNITY AND NORMAL DAMAGE SAVED',a['pf_attuali'],flush=True)
  # Sixty-second: Sorcerous Versatility is tied to actual Sorcerer ASI4,
  # class and feat Metamagic origins are independent and unique.
  card['name']='Collaudo locale · Stregone e Mago Metamagia';card['attributes']={'classe':'Stregone','sottoclasse':'Discendenza Draconica','livello':7,'livelli_classi':[{'classe':'Stregone','livello':3,'sottoclasse':'Discendenza Draconica'},{'classe':'Mago','livello':4,'sottoclasse':'Scuola di Invocazione'}],'regolamento':'2014','for':12,'des':14,'cos':14,'int':16,'sag':12,'car':16,'punti_ferita':'50','pf_attuali':'45','classe_armatura':'14','dadi_vita':'7d6','bonus_competenza':'+3','velocita':'9 m','talenti':[{'nome':'Adepto di Metamagia','automazione':'metamagic-adept'}],'metamagia_conosciuta':['quickened','subtle'],'metamagia_talento':['empowered','distant']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('open-level-up').click();T('multiclass-level-choice').select_option('Stregone');T('ability-advance-mode').select_option('scores');T('ability-advance-first').select_option('car');T('ability-advance-second').select_option('car');page.get_by_text('Stregoneria Versatile · Metamagia (opzione Tasha)',exact=True).click();T('sorcerer-meta-from').select_option('subtle');T('sorcerer-meta-to').select_option('careful');page.get_by_text('Sostituisci una Metamagia dell’Adepto (facoltativo)',exact=True).click();page.get_by_label('Metamagia del talento da sostituire').select_option('empowered');page.get_by_label('Nuova Metamagia',exact=True).select_option('twinned');T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['metamagia_conosciuta']==['quickened','careful'] and a['metamagia_talento']==['twinned','distant'] and str(a['car'])=='18',a
  print('SORCERER VERSATILITY CLASS AND FEAT METAMAGIC ORIGINS SAVED',a['metamagia_conosciuta'],a['metamagia_talento'],flush=True)
  # Sixty-third: only the chosen Sorcerer cantrip, never the Wizard source.
  for rid,name in [('sorc-fire','Dardo di Fuoco'),('sorc-light','Luce')]:
   if not any(r['name']==name for r in catalog['baseSpells']):catalog['baseSpells'].append({'id':'reference:'+rid,'reference_ids':[rid],'referenceOnly':True,'type':'spell','name':name,'source':src,'attributes':{'livello':0,'tempo_lancio':'1 azione','durata':'Istantanea'}})
   acc=next((r for r in catalog['baseSpellAccess'] if r['name']==name and r['spellLevel']==0),None)
   if not acc:catalog['baseSpellAccess'].append({'name':name,'spellLevel':0,'classes':['sorcerer','wizard'],'coreIndexed':True})
   else:acc['classes']=list(set(acc['classes']+['sorcerer','wizard']))
  fire=next(r for r in catalog['baseSpells'] if r['name']=='Dardo di Fuoco');light=next(r for r in catalog['baseSpells'] if r['name']=='Luce');card['name']='Collaudo locale · Stregone e Mago trucchetto';card['attributes']={'classe':'Stregone','sottoclasse':'Discendenza Draconica','livello':7,'livelli_classi':[{'classe':'Stregone','livello':3,'sottoclasse':'Discendenza Draconica'},{'classe':'Mago','livello':4,'sottoclasse':'Scuola di Invocazione'}],'regolamento':'2014','for':12,'des':14,'cos':14,'int':16,'sag':12,'car':16,'punti_ferita':'50','pf_attuali':'45','classe_armatura':'14','dadi_vita':'7d6','bonus_competenza':'+3','velocita':'9 m','incantesimi':[{'nome':fire['name'],'reference_id':fire['reference_ids'][0],'classe_incantatrice':'sorcerer','livello_incantesimo':0},{'nome':fire['name'],'reference_id':fire['reference_ids'][0],'classe_incantatrice':'wizard','livello_incantesimo':0}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('open-level-up').click();T('multiclass-level-choice').select_option('Stregone');T('ability-advance-mode').select_option('scores');T('ability-advance-first').select_option('car');T('ability-advance-second').select_option('car');page.get_by_text('Stregoneria Versatile · trucchetto (opzione Tasha, se concordata)',exact=True).click();T('versatile-cantrip-from').select_option('0');T('versatile-cantrip-to').select_option(light['reference_ids'][0]);T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and [(r['nome'],r['classe_incantatrice']) for r in a['incantesimi']]==[('Luce','sorcerer'),('Dardo di Fuoco','wizard')],a
  print('SORCERER VERSATILITY CANTRIP ORIGIN SAVED',a['incantesimi'],flush=True)
  # Sixty-fourth: Rogue class level 18 forbids a real incoming roll with advantage.
  card['name']='Collaudo locale · Ladro multiclasse Inafferrabile';card['attributes']={'classe':'Ladro','sottoclasse':'Furfante','livello':20,'livelli_classi':[{'classe':'Ladro','livello':18,'sottoclasse':'Furfante'},{'classe':'Guerriero','livello':2,'sottoclasse':''}],'regolamento':'2014','for':12,'des':18,'cos':14,'int':12,'sag':12,'car':10,'punti_ferita':'100','pf_attuali':'85','classe_armatura':'15','dadi_vita':'18d8 + 2d10','bonus_competenza':'+6','velocita':'9 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-amount').fill('12');T('play-damage').click();T('damage-kind').select_option('visible-hit');T('incoming-attack-mode').select_option('advantage');expect(T('apply-resolved-damage')).to_be_disabled();page.get_by_text('Inafferrabile: il tiro avversario non può avere vantaggio. Registra il tiro corretto senza vantaggio prima del danno.',exact=True).wait_for();T('incoming-attack-mode').select_option('normal');T('damage-type').select_option('Perforante');expect(T('apply-resolved-damage')).to_be_enabled();T('apply-resolved-damage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='73',a
  print('ROGUE ELUSIVE ACTUAL ADVANTAGE BLOCK AND NORMAL DAMAGE SAVED',a['pf_attuali'],flush=True)
  # Moon Druid 14 / Fighter 2: Alter Self comes from Thousand Forms.
  catalog['baseSpells'].append({'id':'reference:alter-self-fixture','reference_ids':['alter-self-fixture'],'referenceOnly':True,'type':'spell','name':'Alterare Se Stesso','source':src,'attributes':{'livello':2,'tempo_lancio':'1 azione','gittata':'Incantatore','durata':'Concentrazione, fino a 1 ora','concentrazione':'Sì','scuola':'Trasmutazione'}})
  catalog['baseSpellAccess'].append({'name':'Alterare Se Stesso','spellLevel':2,'classes':['wizard','sorcerer'],'coreIndexed':True});catalog['subclasses'].append({'name':'Circolo della Luna','parent':'Druido','source':src,'id':'moon-alter-fixture'})
  card['name']='Collaudo locale · Druido della Luna e Guerriero Mille Forme';card['attributes']={'classe':'Druido','sottoclasse':'Circolo della Luna','livello':16,'livelli_classi':[{'classe':'Druido','livello':14,'sottoclasse':'Circolo della Luna'},{'classe':'Guerriero','livello':2,'sottoclasse':''}],'regolamento':'2014','for':16,'des':14,'cos':14,'int':12,'sag':18,'car':10,'punti_ferita':'100','pf_attuali':'95','classe_armatura':'15','dadi_vita':'14d8 + 2d10','bonus_competenza':'+5','velocita':'9 m','slot_incantesimi':[{'livello':2,'totale':3,'usati':1,'recupero':'lungo'}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Alterare Se Stesso',exact=False).first.click();expect(living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT'))).to_be_disabled();T('alter-self-inputs').get_by_label('Trasformazione di Alterare Se Stesso').select_option('aquatic');living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click();expect(T('alter-self-effect')).to_contain_text('nuoto pari alla marcia')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['slot_incantesimi'][0]['usati']==1 and a['turno_gioco']['action'] and next(r for r in a['effetti_attivi'] if r['name']=='Alterare Se Stesso')['alter_self']=={'version':1,'mode':'aquatic'},a
  print('MOON DRUID THOUSAND FORMS REAL FREE CAST AND AQUATIC EFFECT SAVED',a['effetti_attivi'],flush=True)
  # Land Druid / Wizard restore shared ordinary slots with independent pools.
  card['name']='Collaudo locale · Druido della Terra e Mago Recupero Naturale';card['attributes']={'classe':'Druido','sottoclasse':'Circolo della Terra','livello':8,'livelli_classi':[{'classe':'Druido','livello':4,'sottoclasse':'Circolo della Terra'},{'classe':'Mago','livello':4,'sottoclasse':'Scuola di Divinazione'}],'regolamento':'2014','for':12,'des':14,'cos':14,'int':16,'sag':16,'car':10,'punti_ferita':'50','pf_attuali':'45','classe_armatura':'14','dadi_vita':'4d8 + 4d6','bonus_competenza':'+3','velocita':'9 m','slot_incantesimi':[{'livello':1,'totale':4,'usati':3,'recupero':'lungo'},{'livello':2,'totale':3,'usati':3,'recupero':'lungo'},{'livello':3,'totale':3,'usati':2,'recupero':'lungo'},{'livello':4,'totale':2,'usati':1,'recupero':'lungo'}]}
  catalog['subclasses'].append({'name':'Circolo della Terra','parent':'Druido','source':src,'id':'land-recovery-fixture'})
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();expect(T('class-open-natural-recovery').first).to_be_disabled();T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click();T('play-tab-combat').click();T('class-open-natural-recovery').first.click();panel=T('class-feature-natural-recovery').first;panel.get_by_label('Liv. 2 · 3 consumati',exact=False).fill('1');T('class-use-natural-recovery').first.click();expect(T('class-pool-natural-recovery').first).to_have_text('0/1');expect(T('class-pool-arcane').first).to_have_text('1/1');T('class-open-arcane').first.click();T('class-feature-arcane').first.get_by_label('Liv. 1 · 3 consumati',exact=False).fill('2');T('class-use-arcane').first.click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and [r['usati'] for r in a['slot_incantesimi']]==[1,2,2,1] and {r['id']:r['usati'] for r in a['risorse_gioco'] if r['id'] in ('tf:natural-recovery','tf:arcane')}=={'tf:natural-recovery':1,'tf:arcane':1},a
  print('LAND DRUID AND WIZARD INDEPENDENT SHORT REST RECOVERY SAVED',a['slot_incantesimi'],flush=True)
  # Genie and Armorer: expanded spells are selectable only for the chosen
  # patron kind, whereas Armorer spells are automatically prepared.
  for cname,subname in [('Warlock','Il Genio'),('Artefice','Armaiolo')]:
   if not any(r['name']==cname for r in catalog['classes']):catalog['classes'].append({'name':cname,'source':src,'progression':[{'level':1,'label':'Incantesimi'}]})
   if not any(r['name']==subname for r in catalog['subclasses']):catalog['subclasses'].append({'name':subname,'parent':cname,'source':src,'id':'fixture-'+subname})
  for sid,name,level,cls,sub,unlock,mode,kind in [('patron-fireball','Palla di Fuoco',3,'Warlock','Il Genio',5,'expanded','efreeti'),('patron-fog','Nube di Nebbia',1,'Warlock','Il Genio',1,'expanded','marid'),('patron-common','Creare Cibo e Acqua',3,'Warlock','Il Genio',5,'expanded',None),('patron-wish','Desiderio',9,'Warlock','Il Genio',17,'expanded',None),('armorer-missiles','Dardo Incantato',1,'Artefice','Armaiolo',3,'prepared',None)]:
   spell={'id':'reference:'+sid,'reference_ids':[sid],'referenceOnly':True,'type':'spell','name':name,'source':src,'attributes':{'livello':level,'tempo_lancio':'1 azione','gittata':'18 m','durata':'Istantanea','scuola':'Evocazione'}}
   catalog.setdefault('subclassSpells',[]).append(spell);catalog.setdefault('spellAccess',[]).append({'id':sid,'name':name,'parent':cls,'subclass':sub,'classLevel':unlock,'spellLevel':level,'mode':mode,'source':src,**({'patronKind':kind} if kind else {})})
  card['name']='Collaudo locale · Genio e Armaiolo';card['attributes']={'classe':'Warlock','sottoclasse':'Il Genio','livello':8,'livelli_classi':[{'classe':'Warlock','livello':5,'sottoclasse':'Il Genio'},{'classe':'Artefice','livello':3,'sottoclasse':'Armaiolo'}],'regolamento':'2014','for':12,'des':14,'cos':14,'int':16,'sag':12,'car':16,'punti_ferita':'50','pf_attuali':'45','classe_armatura':'15','dadi_vita':'8d8','bonus_competenza':'+3','velocita':'9 m','slot_incantesimi':[{'livello':1,'totale':3,'usati':0,'recupero':'lungo'},{'livello':3,'totale':2,'usati':0,'recupero':'breve','origine':'patto'}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-combat').click();genie=T('genie-patron');genie.get_by_label('Tipo di Genio').select_option('efreeti');genie.get_by_label('Recipiente').select_option('lamp');genie.get_by_role('button',name='SCEGLI PATRONO E RECIPIENTE').click()
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Dardo Incantato',exact=False).first.click();expect(living.get_by_text('Sempre preparato dalla sottoclasse',exact=True)).to_be_visible();living.get_by_role('button',name='TORNA AL GRIMORIO').click();living.get_by_label('Solo incantesimi nella scheda').uncheck();living.get_by_label('Cerca incantesimi').fill('Nube di Nebbia');expect(living.get_by_role('button',name='Nube di Nebbia',exact=False)).to_have_count(0);living.get_by_label('Cerca incantesimi').fill('Palla di Fuoco');living.get_by_role('button',name='Palla di Fuoco',exact=False).first.click();living.get_by_role('button',name='AGGIUNGI AL GRIMORIO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['patrono_genio_gioco']['type']=='efreeti' and any(r['nome']=='Palla di Fuoco' and r['classe_incantatrice']=='warlock' for r in a['incantesimi']) and not any(r['nome']=='Dardo Incantato' for r in a['incantesimi']),a
  print('GENIE KIND AND ARMORER AUTOMATIC PREPARATION REAL SAVED',a['incantesimi'],flush=True)
  # Wild Magic Barbarian / Wizard: two dice with restricted choice, actual
  # AC bonus, damage-triggered reaction and reflected force, separate slots.
  if not any(r['name']=='Barbaro' for r in catalog['classes']):catalog['classes'].append({'name':'Barbaro','source':src,'progression':[{'level':1,'label':'Ira'}]})
  catalog['subclasses'].append({'name':'Cammino della Magia Selvaggia','parent':'Barbaro','source':src,'id':'wildbarb-e2e','progression':[{'level':3,'label':'Impeto Selvaggio'}]})
  card['name']='Collaudo locale · Magia Selvaggia e Mago';card['attributes']={'classe':'Barbaro','sottoclasse':'Cammino della Magia Selvaggia','livello':16,'livelli_classi':[{'classe':'Barbaro','livello':14,'sottoclasse':'Cammino della Magia Selvaggia'},{'classe':'Mago','livello':2,'sottoclasse':'Scuola di Divinazione'}],'regolamento':'2014','for':16,'des':14,'cos':16,'int':16,'sag':12,'car':10,'punti_ferita':'100','pf_attuali':'95','classe_armatura':'15','dadi_vita':'14d12 + 2d6','bonus_competenza':'+5','velocita':'9 m','slot_incantesimi':[{'livello':1,'totale':3,'usati':1,'recupero':'lungo'}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('class-open-rage').first.click();rage=T('class-feature-rage').first;rage.get_by_label('Primo d8 Magia Selvaggia').fill('6');rage.get_by_label('Secondo d8 Impeto Controllato').fill('2');dice=rage.get_by_label('Effetto consentito dai d8');assert [o.get_attribute('value') for o in dice.locator('option').all()]==['','6','2'];dice.select_option('6');T('class-use-rage').first.click();T('play-tab-combat').click();panel=T('wild-barbarian-panel');expect(panel.get_by_test_id('wild-barb-active-effect')).to_contain_text('6 · Luci protettive');expect(page.get_by_role('heading',name='CA',exact=True).locator('..').get_by_text('16',exact=True)).to_be_visible()
  T('play-amount').fill('5');T('play-damage').click();T('damage-type').select_option('Fuoco');T('apply-resolved-damage').click();panel.get_by_role('button',name='REAZIONE INSTABILE (REAZIONE)').click();inputs=panel.get_by_test_id('wild-barb-effect-inputs');inputs.get_by_label('Primo d8 Magia Selvaggia').fill('5');inputs.get_by_label('Secondo d8 Impeto Controllato').fill('1');inputs.get_by_label('Effetto consentito dai d8').select_option('5');panel.get_by_role('button',name='SOSTITUISCI IMPETO').click();expect(panel.get_by_test_id('wild-barb-active-effect')).to_contain_text('5 · Risposta di forza');expect(page.get_by_role('heading',name='CA',exact=True).locator('..').get_by_text('15',exact=True)).to_be_visible()
  T('play-amount').fill('4');T('play-damage').click();T('damage-kind').select_option('visible-hit');T('damage-type').select_option('Fuoco');ret=T('wild-barb-retaliation');ret.get_by_label('Origine del colpo').select_option('yes');ret.get_by_label('Aggressore').fill('Orco dimostrativo');ret.get_by_label('D6 forza').fill('3');T('apply-resolved-damage').click();expect(panel.get_by_test_id('wild-barb-last')).to_contain_text('Orco dimostrativo: 3 danni forza')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='86' and a['magia_selvaggia_barbaro_gioco']['surge']['effect']==5 and a['magia_selvaggia_barbaro_gioco']['last']['damage']==3 and a['turno_gioco']['reaction'],a
  T('turn-next-round').click();panel=T('wild-barbarian-panel');panel.get_by_text(re.compile(r'^Magia Corroborante ·')).click();panel.get_by_label('Beneficio').select_option('slot');panel.get_by_label('D3 limite dello slot').fill('2');panel.get_by_label('Slot consumato',exact=True).select_option('0');panel.get_by_role('button',name='USA MAGIA CORROBORANTE (AZIONE)').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['slot_incantesimi'][0]['usati']==0 and a['magia_selvaggia_barbaro_gioco']['restored']==[{'target':'Me stesso','self':True}],a
  print('WILD MAGIC BARBARIAN CONTROLLED SURGE, AC, REACTION, FORCE AND SLOT SAVED',a['magia_selvaggia_barbaro_gioco'],flush=True)
  # Low Barbarian level: pending end-turn spirit must resolve before round advances.
  card['name']='Collaudo locale · Barbaro e Guerriero Spirito Esplosivo';card['attributes']={'classe':'Barbaro','sottoclasse':'Cammino della Magia Selvaggia','livello':5,'livelli_classi':[{'classe':'Barbaro','livello':3,'sottoclasse':'Cammino della Magia Selvaggia'},{'classe':'Guerriero','livello':2,'sottoclasse':''}],'regolamento':'2014','for':16,'des':14,'cos':16,'int':10,'sag':12,'car':10,'punti_ferita':'44','pf_attuali':'40','classe_armatura':'15','dadi_vita':'3d12 + 2d10','bonus_competenza':'+3','velocita':'9 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('class-open-rage').first.click();rage=T('class-feature-rage').first;rage.get_by_label('Primo d8 Magia Selvaggia').fill('3');expect(rage.get_by_label('Secondo d8 Impeto Controllato')).to_have_count(0);rage.get_by_role('textbox',name='Creatura visibile',exact=True).fill('Orco dimostrativo');rage.get_by_label('Distanza dalla creatura (m)',exact=True).fill('4');rage.get_by_role('checkbox',name='Creatura visibile').check();rage.get_by_label('Aspetto dello spirito').select_option('pixie');rage.get_by_label('Posizione dello spirito').fill('Accanto alla porta');rage.get_by_label('Distanza dalla creatura alla posizione (m)').fill('1');rage.get_by_role('checkbox',name='Spazio libero').check();T('class-use-rage').first.click();T('play-tab-combat').click();panel=T('wild-barbarian-panel');spirit=panel.get_by_test_id('wild-barb-spirit');expect(spirit).to_be_visible();spirit.get_by_role('button',name='AGGIUNGI CREATURA').click();spirit.get_by_label('Creatura 1',exact=True).fill('Orco dimostrativo');spirit.get_by_label('Distanza (m)',exact=True).fill('1');spirit.get_by_label('Totale effettivo del tiro salvezza').fill('4');spirit.get_by_label('D6 forza (se almeno un TS fallito)').fill('5');spirit.get_by_role('button',name='RISOLVI ESPLOSIONE DI FINE TURNO').click();expect(panel.get_by_test_id('wild-barb-last')).to_contain_text('Orco dimostrativo: TS 4/14 · 5 forza')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and not a['magia_selvaggia_barbaro_gioco']['spirits'] and a['magia_selvaggia_barbaro_gioco']['last']['explosion'][0]['damage']==5,a
  print('WILD MAGIC BARBARIAN SPIRIT END-TURN EXPLOSION SAVED',a['magia_selvaggia_barbaro_gioco']['last'],flush=True)
  # A single-class Lore Bard forged directly at level three must receive its
  # three distinct subclass skills, in addition to starting class choices.
  page.goto(origin+'/crea?type=character');T('name-field').fill('Collaudo locale · Bardo della Sapienza 3')
  for key,val in {'classe':'Bardo','livello':'3','sottoclasse':'Collegio della Sapienza','cos':'14','car':'16','for':'10','des':'14','int':'12','sag':'12'}.items():T('attr-'+key).fill(val)
  for i,skill in enumerate(['Acrobazia','Percezione','Persuasione']):T(f'starting-startingSkills-{i}').select_option(skill)
  for i,instrument in enumerate(['Liuto','Flauto','Tamburo']):T(f'starting-startingTools-{i}').select_option(instrument)
  T('fixed-starting-hp').click();posts=len([w for w in writes if w==('POST','/api/cards')]);T('save-btn').click();assert len([w for w in writes if w==('POST','/api/cards')])==posts
  assert 'Acrobazia' not in [o.get_attribute('value') for o in T('lore-skill-0').locator('option').all()]
  for i,skill in enumerate(['Arcano','Natura','Storia']):T(f'lore-skill-{i}').select_option(skill)
  T('save-btn').click();page.wait_for_url('**/carta/fixture-card');a=card['attributes'];assert a['competenze']==['Acrobazia','Percezione','Persuasione','Arcano','Natura','Storia'] and 'livelli_classi' not in a,a
  print('SINGLE CLASS LORE BARD SIX DISTINCT SKILLS FORGED',a['competenze'],flush=True)
  # High-elf racial teleportation: actual ASI, language grant, INT source,
  # bonus action and one independent use restored on short rest.
  catalog.setdefault('feats',[]).append({'id':'feat-fey-teleportation','name':'Teletrasporto Fatato','source':src})
  if not any(r['name']=='Passo Velato' for r in catalog['baseSpells']):
   catalog['baseSpells'].append({'id':'reference:fey-misty','reference_ids':['fey-misty'],'referenceOnly':True,'type':'spell','name':'Passo Velato','source':src,'attributes':{'livello':2,'tempo_lancio':'1 azione bonus','durata':'Istantanea','concentrazione':'No','scuola':'Evocazione','gittata':'Incantatore'}})
   catalog['baseSpellAccess'].append({'name':'Passo Velato','spellLevel':2,'classes':['wizard','sorcerer'],'coreIndexed':True})
  card['name']='Collaudo locale · Elfo Alto multiclasse Teletrasporto Fatato';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':4,'livelli_classi':[{'classe':'Guerriero','livello':3,'sottoclasse':'Campione'},{'classe':'Ladro','livello':1,'sottoclasse':''}],'regolamento':'2014','razza':'Elfo Alto','for':16,'des':16,'cos':14,'int':12,'sag':10,'car':16,'punti_ferita':'38','pf_attuali':'38','classe_armatura':'16','dadi_vita':'3d10 + 1d8','bonus_competenza':'+2','velocita':'9 m','linguaggi':['Comune','Elfico']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('open-level-up').click();T('multiclass-level-choice').select_option('Guerriero');T('ability-advance-mode').select_option('feat');T('ability-advance-feat').select_option('feat-fey-teleportation');T('ability-advance-feat-stat').select_option('car');T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['talenti'][0]['automazione']=='fey-teleportation' and str(a['car'])=='17' and a['linguaggi']==['Comune','Elfico','Silvano'],a
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Passo Velato',exact=False).first.click();expect(T('racial-magic-cast')).to_contain_text('INT');living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and not a.get('slot_incantesimi') and a['turno_gioco']['lastRacialMagic']['ability']=='int' and a['turno_gioco']['bonus'] and any(r['id']=='tf:fey-teleportation-misty-step' and r['usati']==1 for r in a['risorse_gioco']),a
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and any(r['id']=='tf:fey-teleportation-misty-step' and r['usati']==0 for r in a['risorse_gioco']),a
  print('HIGH ELF FEY TELEPORTATION, LANGUAGE, INT AND SHORT REST SAVED',a['talenti'],flush=True)
  # Explicitly managed empty equipment is already proof of compatibility;
  # no second armor/shield confirmation or redundant choice is shown.
  if not any(r['name']=='Canto della Lama' for r in catalog['subclasses']):catalog['subclasses'].append({'name':'Canto della Lama','parent':'Mago','id':'bladesong-tasha-fixture','source':src})
  card['name']='Collaudo locale · Mago Ladro Canto della Lama';card['attributes']={'classe':'Mago','sottoclasse':'Canto della Lama','livello':7,'livelli_classi':[{'classe':'Mago','livello':6,'sottoclasse':'Canto della Lama'},{'classe':'Ladro','livello':1,'sottoclasse':''}],'regolamento':'2014','for':10,'des':16,'cos':14,'int':18,'sag':12,'car':10,'punti_ferita':'44','pf_attuali':'44','classe_armatura':'13','dadi_vita':'6d6 + 1d8','bonus_competenza':'+3','velocita':'9 m','equipaggiamento_attivo':{}}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-combat').click();panel=T('bladesinger-panel');expect(T('bladesong-equipment')).to_contain_text('nessuna armatura');assert panel.get_by_label('Scudo impugnato').count()==0;panel.get_by_role('button',name='ATTIVA MELODIA').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['privilegi_classe_gioco']['active']['bladesong']['rounds']==10 and a['turno_gioco']['bonus'],a
  print('BLADESONG VERIFIED EQUIPMENT WITHOUT SECOND CONFIRMATION SAVED',a['privilegi_classe_gioco']['active']['bladesong'],flush=True)
  # Dragon Hide: actual unarmored CA, optional claws are slashing unarmed
  # attack; the existing card layout and equipment remain unchanged.
  card['name']='Collaudo locale · Dragonide Pelle di Drago';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':4,'regolamento':'2014','razza':'Dragonide','for':16,'des':14,'cos':14,'int':12,'sag':10,'car':14,'punti_ferita':'38','pf_attuali':'38','classe_armatura':'12','dadi_vita':'4d10','bonus_competenza':'+2','velocita':'9 m','talenti':['Pelle di Drago'],'equipaggiamento_attivo':{}}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('character-sheet').locator('header').get_by_text('CA',exact=True).locator('..').get_by_text('15',exact=True).wait_for();combat=T('combat-attack-panel');T('play-attack').click()
  combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('unarmed');combat.get_by_role('checkbox',name=re.compile('Pelle di Drago')).check();expect(combat.get_by_text('Danni: 1d4+3 tagliente',exact=True)).to_be_visible()
  combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');combat.get_by_text('Calcola danni dell’arma (facoltativo)',exact=True).click();combat.get_by_label('d4 · dado 1').fill('4');combat.get_by_role('button',name='REGISTRA ESITO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['attacks'][0]['dragonClaws'] and a['turno_gioco']['attacks'][0]['resolvedWeaponDamage']==7 and a['turno_gioco']['attacks'][0]['weaponDamageType']=='tagliente',a
  print('DRAGON HIDE REAL AC AND CLAWS SAVED',a['turno_gioco']['attacks'][0],flush=True)
  # Half-orc: actual drop prevented by racial endurance, immediate weapon
  # reaction and optional extra weapon die are independent resources.
  catalog['weapons'].append({'name':'Ascia Bipenne','id':'orc-fury-axe','source':src,'category':'guerra_mischia','damageDice':'1d12','damageType':'tagliente','twoHanded':True,'heavy':True})
  card['name']='Collaudo locale · Mezzorco Furia Orchesca';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':4,'regolamento':'2014','razza':'Mezzorco','for':16,'des':14,'cos':14,'int':12,'sag':10,'car':14,'punti_ferita':'38','pf_attuali':'5','pf_temporanei':'2','classe_armatura':'15','dadi_vita':'4d10','bonus_competenza':'+2','velocita':'9 m','talenti':['Furia Orchesca'],'equipaggiamento':['Ascia Bipenne']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-amount').fill('7');T('play-damage').click();T('damage-type').select_option('Fuoco');T('survival-options').get_by_label('Privilegio quando scendi a 0 PF').select_option('relentless-endurance');T('apply-resolved-damage').click()
  combat=T('combat-attack-panel');T('orc-fury-reaction').click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('orc-fury-axe');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');combat.get_by_role('checkbox',name=re.compile('Furia Orchesca · dado aggiuntivo')).check();combat.get_by_label('Dado Furia Orchesca 1 (d12)').fill('8');combat.get_by_role('button',name='REGISTRA ESITO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];r=a['turno_gioco']['attacks'][0];assert saved.value.ok and a['pf_attuali']=='1' and a['turno_gioco']['reaction'] and r['orcFuryReaction'] and r['orcFury']['total']==8 and {r['id']:r['usati'] for r in a['risorse_gioco'] if r['id'] in ('tf:orcish-fury','tf:relentless-endurance')}=={'tf:orcish-fury':1,'tf:relentless-endurance':1},a
  print('ORCISH FURY REAL ENDURANCE REACTION AND EXTRA D12 SAVED',r,flush=True)
  # Gnome: actual damage triggers the reaction automatically, invisibility
  # remains through next round and ends on the first actual attack (even miss).
  card['name']='Collaudo locale · Gnomo Scomparire';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':4,'regolamento':'2014','razza':'Gnomo','for':16,'des':14,'cos':14,'int':12,'sag':10,'car':14,'punti_ferita':'38','pf_attuali':'38','classe_armatura':'15','dadi_vita':'4d10','bonus_competenza':'+2','velocita':'7,5 m','talenti':['Scomparire']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();expect(T('fade-away-reaction')).to_have_count(0);T('play-amount').fill('3');T('play-damage').click()
  if T('damage-rules-panel').count():T('damage-type').select_option('Fuoco');T('apply-resolved-damage').click()
  T('fade-away-reaction').click();expect(T('fade-away-active')).to_be_visible()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='35' and a['turno_gioco']['reaction'] and a['scomparire_gioco']['invisibleUntil']==2 and any(r['id']=='tf:fade-away' and r['usati']==1 for r in a['risorse_gioco']),a
  T('turn-next-round').click();expect(T('fade-away-active')).to_be_visible();combat=T('combat-attack-panel');T('play-attack').click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('unarmed');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('miss');combat.get_by_role('button',name='REGISTRA ESITO').click();expect(T('fade-away-active')).to_have_count(0)
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['scomparire_gioco']['invisibleUntil'] is None and a['turno_gioco']['attacks'][0]['roll']=='advantage' and a['turno_gioco']['attacks'][0]['outcome']=='miss',a
  print('FADE AWAY DAMAGE TRIGGER, REACTION, ADVANTAGE AND END SAVED',a['turno_gioco']['attacks'][0],flush=True)
  # Celestial Warlock cantrips are known automatically and use CHA independent
  # of the cleric's spell sources and do not spend a normal spell selection.
  for cname,subname in [('Warlock','Il Celestiale'),('Chierico','Dominio della Vita'),('Chierico','Dominio della Forgia')]:
   if not any(r['name']==cname for r in catalog['classes']):catalog['classes'].append({'name':cname,'source':src,'progression':[{'level':1,'label':'Incantesimi'}]})
   if not any(r['name']==subname for r in catalog['subclasses']):catalog['subclasses'].append({'name':subname,'parent':cname,'source':src,'id':'v74-'+subname})
  for sid,name,school,classes in [('celestial-light','Luce','Invocazione',['wizard','cleric']),('celestial-flame','Fiamma Sacra','Invocazione',['cleric'])]:
   catalog['baseSpells']=[r for r in catalog['baseSpells'] if r['name'].lower()!=name.lower()]
   catalog['baseSpells'].append({'id':'reference:'+sid,'reference_ids':[sid],'referenceOnly':True,'type':'spell','name':name,'source':src,'attributes':{'livello':0,'tempo_lancio':'1 azione','durata':'1 ora' if name=='Luce' else 'Istantanea','concentrazione':'No','scuola':school,'gittata':'Contatto' if name=='Luce' else '18 m'}})
   catalog['baseSpellAccess']=[r for r in catalog['baseSpellAccess'] if r['name'].lower()!=name.lower()]
   catalog['baseSpellAccess'].append({'name':name,'spellLevel':0,'classes':classes,'coreIndexed':True})
  card['name']='Collaudo locale · Celestiale e Chierico';card['attributes']={'classe':'Warlock','sottoclasse':'Il Celestiale','livello':3,'livelli_classi':[{'classe':'Warlock','livello':2,'sottoclasse':'Il Celestiale'},{'classe':'Chierico','livello':1,'sottoclasse':'Dominio della Vita'}],'regolamento':'2014','for':10,'des':14,'cos':14,'int':12,'sag':16,'car':18,'punti_ferita':'24','pf_attuali':'24','classe_armatura':'14','dadi_vita':'3d8','bonus_competenza':'+2','velocita':'9 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Fiamma Sacra',exact=False).first.click();expect(T('celestial-bonus-cantrip')).to_contain_text('Carisma');living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Luce',exact=False).first.click();expect(T('celestial-bonus-cantrip')).to_be_visible();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['action'] and not any(r.get('usati',0)>0 for r in a.get('slot_incantesimi',[])),a
  print('CELESTIAL BONUS CANTRIPS REAL MULTICLASS CAST SAVED',a['turno_gioco'],flush=True)
  # Forge Cleric's smith tools are an automatic class-level proficiency.
  catalog.setdefault('tools',[]).append({'id':'forge-smith-fixture','key':'strumenti da fabbro','name':'Strumenti da Fabbro','source':src})
  card['name']='Collaudo locale · Guerriero Chierico Forgia';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':4,'livelli_classi':[{'classe':'Guerriero','livello':3,'sottoclasse':'Campione'},{'classe':'Chierico','livello':1,'sottoclasse':'Dominio della Forgia'}],'regolamento':'2014','for':16,'des':14,'cos':14,'int':12,'sag':16,'car':10,'punti_ferita':'38','pf_attuali':'38','classe_armatura':'15','dadi_vita':'3d10 + 1d8','bonus_competenza':'+2','velocita':'9 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-combat').click();page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro',exact=True).select_option('tool');page.locator('label').filter(has_text=re.compile(r'^Strumento')).locator('select').first.select_option('forge-smith-fixture');page.locator('label').filter(has_text=re.compile(r'^Caratteristica')).locator('select').first.select_option('for');page.get_by_label('Risultato naturale del d20',exact=True).fill('10');expect(T('check-result')).to_contain_text('15')
  print('FORGE CLERIC AUTO SMITH TOOL PROFICIENCY REAL CHECK PASSED',T('check-result').inner_text(),flush=True)
  # Tiefling fire dice and fire cloak: real spell, actual enemy hit and d4.
  fire={'id':'reference:flegesto-fire','reference_ids':['flegesto-fire'],'referenceOnly':True,'type':'spell','name':'Dardo di Fuoco','source':src,'attributes':{'livello':0,'tempo_lancio':'1 azione','durata':'Istantanea','concentrazione':'No','gittata':'36 m','scuola':'Invocazione','attacco_incantesimo':'ranged','tipi_danno':['fuoco'],'infligge_danno':True,'danno_dadi_verificati':{'count':1,'sides':10,'up':0,'fixed':0,'mode':'attack'}}}
  catalog['baseSpells']=[r for r in catalog['baseSpells'] if r['name'].lower()!='dardo di fuoco']+[fire];catalog['baseSpellAccess']=[r for r in catalog['baseSpellAccess'] if r['name'].lower()!='dardo di fuoco']+[{'name':'Dardo di Fuoco','spellLevel':0,'classes':['wizard','sorcerer'],'coreIndexed':True}]
  card['name']='Collaudo locale · Tiefling Fiamme di Flegesto';card['attributes']={'classe':'Mago','livello':4,'regolamento':'2014','razza':'Tiefling','for':10,'des':14,'cos':14,'int':16,'sag':12,'car':14,'punti_ferita':'28','pf_attuali':'28','classe_armatura':'12','dadi_vita':'4d6','bonus_competenza':'+2','velocita':'9 m','talenti':['Fiamme di Flegesto'],'incantesimi':[{'nome':'Dardo di Fuoco','reference_id':'flegesto-fire','classe_incantatrice':'wizard','livello_incantesimo':0}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Dardo di Fuoco',exact=False).first.click();living.get_by_role('checkbox',name=re.compile('Fiamme di Flegesto · avvolgiti')).check();damage=living.locator('details').filter(has=page.get_by_text(re.compile(r'^Calcola danni ·'))).first;damage.locator('summary').click();damage.get_by_label('Esito al tavolo').select_option('hit');damage.get_by_label('d10 · 1',exact=True).fill('1');damage.get_by_label('Fiamme di Flegesto · nuovo d10').fill('6');expect(T('spell-damage-result')).to_contain_text('6');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['lastSpellDamage']['total']==6 and a['fiamme_flegesto_gioco']['until']==2,a
  T('play-amount').fill('3');T('play-damage').click();T('damage-kind').select_option('melee-hit');T('damage-type').select_option('Tagliente');firePanel=T('flegesto-retaliation');firePanel.get_by_label('Origine colpo (Flegesto)').select_option('yes');firePanel.get_by_label('Distanza aggressore (Flegesto)').fill('1.5');firePanel.get_by_label('Creatura colpita dalle fiamme').fill('Orco dimostrativo');firePanel.get_by_label('d4 Fiamme di Flegesto').fill('4');T('apply-resolved-damage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='25' and a['fiamme_flegesto_gioco']['last']['damage']==4 and not a['turno_gioco']['reaction'],a
  print('FLEGESTO VERIFIED FIRE REROLL AND RETALIATION SAVED',a['fiamme_flegesto_gioco'],flush=True)
  # Halfling's ally reroll uses the shared reaction and suppresses personal Lucky
  # through the next real turn; after expiry a real personal d20 is rerolled.
  card['name']='Collaudo locale · Halfling Fortuna Generosa';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':4,'regolamento':'2014','razza':'Halfling','for':16,'des':14,'cos':14,'int':12,'sag':10,'car':14,'punti_ferita':'38','pf_attuali':'38','classe_armatura':'15','dadi_vita':'4d10','bonus_competenza':'+2','velocita':'7,5 m','talenti':['Fortuna Generosa']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-combat').click();racial=T('racial-talents');racial.get_by_text('Fortuna Generosa · reazione',exact=True).click();racial.get_by_label('Alleato',exact=True).fill('Alleato dimostrativo');racial.get_by_label('Distanza alleato (m)').fill('9');racial.get_by_role('checkbox',name='Vedo l’alleato').check();racial.get_by_label('Nuovo d20 dell’alleato').fill('7');racial.get_by_role('button',name='USA FORTUNA GENEROSA').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['reaction'] and a['fortuna_generosa_gioco']['last']['replacement']==7,a
  T('turn-next-round').click();T('turn-next-round').click();T('play-tab-combat').click();page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro',exact=True).select_option('ability');page.locator('label').filter(has_text=re.compile(r'^Caratteristica')).locator('select').first.select_option('for');page.get_by_label('Risultato naturale del d20',exact=True).fill('1');page.get_by_label('Fortunato razziale · dado da ritirare').select_option('first');page.get_by_label('Nuovo d20 Fortunato').fill('12');expect(T('check-result')).to_contain_text('15');page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['lastHalflingLuck']['replacement']==12,a
  print('BOUNTIFUL LUCK ALLY AND PERSONAL REROLL REAL SAVED',a['fortuna_generosa_gioco'],flush=True)
  # Artificer Initiate on a non-artificer actual level-up, independent free use,
  # normal spell slots permitted, INT and chosen artisan tool proficiency.
  catalog.setdefault('feats',[]).append({'id':'feat-artificer-initiate','name':'Rudimenti da Artefice','source':src})
  catalog.setdefault('tools',[]).append({'id':'art-initiate-smith','key':'strumenti da fabbro','name':'Strumenti da Fabbro','kind':'artisan','source':src})
  for rid,name,level,duration in [('art-initiate-light','Luce',0,'1 ora'),('art-initiate-disguise','Camuffare Se Stesso',1,'1 ora')]:
   catalog['baseSpells']=[r for r in catalog['baseSpells'] if r['name'].lower()!=name.lower()]
   catalog['baseSpells'].append({'id':'reference:'+rid,'reference_ids':[rid],'referenceOnly':True,'type':'spell','name':name,'source':src,'attributes':{'livello':level,'tempo_lancio':'1 azione','durata':duration,'concentrazione':'No','scuola':'Illusione' if level else 'Invocazione','gittata':'Incantatore' if level else 'Contatto'}})
   catalog['baseSpellAccess']=[r for r in catalog['baseSpellAccess'] if r['name'].lower()!=name.lower()]+[{'name':name,'spellLevel':level,'classes':['artificer','wizard'],'coreIndexed':True}]
  if not any(r['name']=='Bardo' for r in catalog['classes']):catalog['classes'].append({'name':'Bardo','source':src,'progression':[{'level':1,'label':'Incantesimi'}]})
  card['name']='Collaudo locale · Guerriero Bardo Rudimenti da Artefice';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':4,'livelli_classi':[{'classe':'Guerriero','livello':3,'sottoclasse':'Campione'},{'classe':'Bardo','livello':1,'sottoclasse':''}],'regolamento':'2014','for':16,'des':16,'cos':14,'int':16,'sag':10,'car':14,'punti_ferita':'38','pf_attuali':'38','classe_armatura':'16','dadi_vita':'3d10 + 1d8','bonus_competenza':'+2','velocita':'9 m','slot_incantesimi':[{'livello':1,'totale':2,'usati':0}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('open-level-up').click();T('multiclass-level-choice').select_option('Guerriero');T('ability-advance-mode').select_option('feat');T('ability-advance-feat').select_option('feat-artificer-initiate');T('artificer-initiate-cantrip').select_option('art-initiate-light');T('artificer-initiate-spell').select_option('art-initiate-disguise');T('artificer-initiate-tool').select_option('art-initiate-smith');T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['talenti'][0]['automazione']=='artificer-initiate' and a['talenti'][0]['strumento_talento']['id']=='art-initiate-smith',a
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Camuffare Se Stesso',exact=False).first.click();expect(living.get_by_text(re.compile('Talento: caratteristica INT, CD 14'))).to_be_visible();living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and all(r['usati']==0 for r in a['slot_incantesimi']) and any(r['id']=='tf:artificer-initiate' and r['usati']==1 for r in a['risorse_gioco']),a
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Camuffare Se Stesso',exact=False).first.click();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and sum(r['usati'] for r in a['slot_incantesimi'])==1 and any(r['id']=='tf:artificer-initiate' and r['usati']==1 for r in a['risorse_gioco']),a
  T('play-tab-combat').click();page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro',exact=True).select_option('tool');page.locator('label').filter(has_text=re.compile(r'^Strumento')).locator('select').first.select_option('art-initiate-smith');page.locator('label').filter(has_text=re.compile(r'^Caratteristica')).locator('select').first.select_option('int');page.get_by_label('Risultato naturale del d20',exact=True).fill('10');expect(T('check-result')).to_contain_text('16')
  T('play-tab-rest').click();T('play-long-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and any(r['id']=='tf:artificer-initiate' and r['usati']==0 for r in a['risorse_gioco']),a
  print('ARTIFICER INITIATE REAL MULTICLASS LEVEL, FREE AND SLOT CASTS, INT AND ARTISAN TRAINING SAVED',a['talenti'],flush=True)
  # Appostato: the real stealth roll consumes Cunning Action; actual ranged
  # miss preserves hiding; actual hit reveals the position, separate from dim-light checks.
  catalog.setdefault('weapons',[]).append({'id':'skulker-bow','name':'Arco Corto','source':src,'category':'semplice_distanza','damageDice':'1d6','damageType':'perforante','properties':'Munizioni, Due Mani','twoHanded':True})
  card['name']='Collaudo locale · Ladro Guerriero Appostato';card['attributes']={'classe':'Ladro','livello':5,'livelli_classi':[{'classe':'Ladro','livello':4,'sottoclasse':''},{'classe':'Guerriero','livello':1,'sottoclasse':''}],'regolamento':'2014','for':10,'des':16,'cos':14,'int':12,'sag':14,'car':10,'punti_ferita':'38','pf_attuali':'38','classe_armatura':'15','dadi_vita':'4d8 + 1d10','bonus_competenza':'+3','velocita':'9 m','talenti':['Appostato'],'competenze':['Furtività'],'competenze_armi':['Armi semplici'],'equipaggiamento':['Arco Corto']}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-combat').click();page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro',exact=True).select_option('skill');page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Percezione');page.get_by_role('checkbox',name=re.compile('Percezione visiva in luce fioca')).check();page.get_by_label('Risultato naturale del d20',exact=True).fill('10');expect(T('check-result')).to_contain_text('12');expect(T('passive-check')).to_contain_text('12')
  page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Furtività');hide=T('skulker-hide');hide.get_by_text('Appostato · Nascondersi',exact=True).click();hide.get_by_role('button',name='TENTA DI NASCONDERTI').click();hide.get_by_label('Creatura rispetto alla quale ti nascondi').fill('Guardia dimostrativa');hide.get_by_label('Percezione effettiva dell’avversario').fill('14');hide.locator('label').filter(has_text=re.compile(r'^Azione')).locator('select').first.select_option('bonus');page.get_by_label('Risultato naturale del d20',exact=True).fill('10');expect(hide).to_contain_text('Nascondimento riuscito');page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['bonus'] and a['appostato_gioco']['last']['success'] and a['appostato_gioco']['last']['total']==16,a
  combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA(?: \(\d+\))?$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('skulker-bow');panel=T('skulker-attack');panel.get_by_label('Appostato · visibilità rispetto al bersaglio').select_option('hidden');panel.get_by_label('Creatura effettiva').fill('Guardia dimostrativa');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('miss');expect(panel).to_contain_text('non riveli');combat.get_by_role('button',name='REGISTRA ESITO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['attacks'][0]['roll']=='advantage' and a['appostato_gioco']['last']['retainsHidden'],a
  T('turn-next-round').click();combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA(?: \(\d+\))?$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('skulker-bow');panel=T('skulker-attack');panel.get_by_label('Appostato · visibilità rispetto al bersaglio').select_option('hidden');panel.get_by_label('Creatura effettiva').fill('Guardia dimostrativa');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('hit');expect(panel).to_contain_text('riveli la posizione');combat.get_by_role('button',name='REGISTRA ESITO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and not a['appostato_gioco']['last']['retainsHidden'],a
  print('SKULKER REAL DIM LIGHT, STEALTH AND RANGED MISS/HIT POSITION SAVED',a['appostato_gioco'],flush=True)
  # PHB Dragonborn racial breath and Xanathar Dragon Fear share the same short-rest pool.
  catalog.setdefault('feats',[]).append({'id':'feat-dragon-fear','name':'Paura Draconica','source':src})
  card['name']='Collaudo locale · Dragonide Paura Draconica';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':4,'livelli_classi':[{'classe':'Guerriero','livello':3,'sottoclasse':'Campione'},{'classe':'Ladro','livello':1,'sottoclasse':''}],'regolamento':'2014','razza':'Dragonide','for':16,'des':14,'cos':16,'int':10,'sag':10,'car':15,'punti_ferita':'38','pf_attuali':'38','classe_armatura':'15','dadi_vita':'3d10 + 1d8','bonus_competenza':'+2','velocita':'9 m'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('open-level-up').click();T('multiclass-level-choice').select_option('Guerriero');T('ability-advance-mode').select_option('feat');T('ability-advance-feat').select_option('feat-dragon-fear');T('ability-advance-feat-stat').select_option('car');T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['talenti'][0]['automazione']=='dragon-fear' and str(a['car'])=='16',a
  T('play-tab-combat').click();panel=T('dragonborn-breath');panel.locator('summary').click();panel.get_by_label('Discendenza draconica').select_option('rosso');panel.get_by_role('button',name='CONFERMA DISCENDENZA').click();expect(panel).to_contain_text('resistenza a fuoco');panel.get_by_label('Utilizzo condiviso').select_option('roar');expect(panel).to_contain_text('CD 14')
  panel.get_by_label('Creatura',exact=True).fill('Orco dimostrativo');panel.get_by_label('Distanza (m)').fill('9');panel.get_by_label('Totale TS').fill('12');panel.get_by_role('button',name='AGGIUNGI CREATURA').click();panel.get_by_label('Creatura',exact=True).nth(1).fill('Guardia cieca e sorda');panel.get_by_label('Distanza (m)').nth(1).fill('6');panel.get_by_role('checkbox',name='Può vedermi').nth(1).uncheck();panel.get_by_role('checkbox',name='Può udirmi').nth(1).uncheck();panel.get_by_role('button',name='RUGGISCI').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['action'] and a['dragonide_gioco']['fears']==[{'target':'Orco dimostrativo','remaining':10,'dc':14}] and any(r['id']=='tf:dragonborn-breath' and r['usati']==1 for r in a['risorse_gioco']),a
  panel.get_by_label('Creatura che ha subito danni').select_option('Orco dimostrativo');panel.get_by_label('Danni subiti').fill('3');panel.get_by_label('Nuovo TS Saggezza').fill('15');panel.get_by_role('button',name='RIPETI TS DOPO DANNI').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['dragonide_gioco']['fears']==[],a
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and any(r['id']=='tf:dragonborn-breath' and r['usati']==0 for r in a['risorse_gioco']),a
  T('play-tab-combat').click();panel=T('dragonborn-breath');
  if not panel.evaluate('(node)=>node.open'):panel.locator('summary').click()
  panel.get_by_label('Utilizzo condiviso').select_option('breath');panel.get_by_label('d6 1',exact=True).fill('5');panel.get_by_label('d6 2',exact=True).fill('4');panel.get_by_label('Creatura',exact=True).fill('Orco dimostrativo');panel.get_by_role('checkbox',name='Nell’area effettiva').check();panel.get_by_label('Totale TS').fill('14');panel.get_by_role('button',name='USA ARMA A SOFFIO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['dragonide_gioco']['last']['results'][0]['damage']==4 and any(r['id']=='tf:dragonborn-breath' and r['usati']==1 for r in a['risorse_gioco']),a
  print('DRAGON FEAR REAL RACIAL FEAT LEVEL, ROAR, REPEAT SAVE AND SHARED BREATH RESOURCE SAVED',a['dragonide_gioco'],flush=True)
  # Bigby: actual multiclass talent acquisition, permanent variant, critical damage and saving throw.
  catalog.setdefault('feats',[]).extend([{'id':'feat-giant-strike','name':'Colpo dei Giganti','source':src}])
  catalog.setdefault('weapons',[]).append({'id':'giant-feat-sword','name':'Spada Lunga','source':src,'category':'guerra_mischia','damageDice':'1d8','damageType':'tagliente','properties':'Versatile (1d10)'})
  for c in catalog['classes']:
   if c['name']=='Guerriero' and not any(r.get('level')==5 and 'Attacco Extra' in r.get('label','') for r in c.get('progression',[])):c.setdefault('progression',[]).append({'level':5,'label':'Attacco Extra'})
  giantbase={'classe':'Guerriero','sottoclasse':'Campione','livello':6,'regolamento':'2014','for':16,'des':14,'cos':14,'int':12,'sag':16,'car':14,'punti_ferita':'50','pf_attuali':'30','classe_armatura':'15','dadi_vita':'6d10','bonus_competenza':'+3','velocita':'9 m','equipaggiamento':['Spada Lunga']}
  card['name']='Collaudo locale · Colpo dei Giganti';card['attributes']={**giantbase,'livelli_classi':[{'classe':'Guerriero','livello':5,'sottoclasse':'Campione'},{'classe':'Ladro','livello':1,'sottoclasse':''}],'dadi_vita':'5d10 + 1d8'}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('open-level-up').click();T('multiclass-level-choice').select_option('Guerriero');T('ability-advance-mode').select_option('feat');T('ability-advance-feat').select_option('feat-giant-strike');T('giant-strike-choice').select_option('frost');T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['talenti'][0]['colpo_giganti']=='frost',a
  T('play-tab-combat').click();combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('giant-feat-sword');combat.locator('label').filter(has_text=re.compile(r'^Esito del tiro')).locator('select').first.select_option('critical');g=T('giant-strike-input');g.get_by_role('checkbox').check();g.get_by_label('Bersaglio effettivo').fill('Orco dimostrativo');g.get_by_label('Dado dei Giganti 1 (d6)',exact=True).fill('5');g.get_by_label('Dado dei Giganti 2 (d6)',exact=True).fill('4');g.get_by_label('Caratteristica CD').select_option('for');g.locator('label').filter(has_text=re.compile(r'^TS COS')).locator('input').fill('10');combat.get_by_role('button',name='REGISTRA ESITO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['attacks'][0]['giantStrike']['damage']==9 and a['colpo_giganti_gioco']['effects'][0]['effect']=='velocita-zero' and any(r['id']=='tf:giant-strike' and r['usati']==1 for r in a['risorse_gioco']),a
  print('GIANT STRIKE REAL ACQUISITION CRITICAL DAMAGE AND EFFECT SAVED',a['colpo_giganti_gioco'],flush=True)
  # Six Bigby successors operate off the same verified permanent lineage.
  names={'fire':'Ardore dei Giganti del Fuoco','stone':'Entusiasmo dei Giganti delle Pietre','frost':'Furia dei Giganti del Gelo','cloud':'Scaltrezza dei Giganti delle Nuvole','storm':'Spirito dei Giganti delle Tempeste','hill':'Vigore dei Giganti delle Colline'}
  def giantpc(kind):
   card['name']='Collaudo locale · '+names[kind];card['attributes']={**giantbase,'talenti':[{'nome':'Colpo dei Giganti','colpo_giganti':kind},{'nome':names[kind],'caratteristica':'for'}]}
   page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-combat').click()
  giantpc('fire');p=T('giant-successor-panel');p.get_by_text('Innesco Ustionante · sostituisci un attacco',exact=True).click();p.get_by_label('d8',exact=True).fill('6');p.get_by_label('Creatura',exact=True).fill('Orco dimostrativo');p.get_by_label('Distanza (m)').fill('4.5');p.get_by_label('Totale TS Destrezza').fill('12');p.get_by_role('button',name='AGGIUNGI CREATURA').click();p.get_by_label('Creatura',exact=True).nth(1).fill('Goblin dimostrativo');p.get_by_label('Distanza (m)').nth(1).fill('3');p.get_by_label('Totale TS Destrezza').nth(1).fill('14');p.get_by_role('button',name='SOSTITUISCI ATTACCO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['attacks'][0]['foregone'] and [r['damage'] for r in a['talenti_giganti_gioco']['last']['results']]==[9,4],a
  print('GIANT FIRE ACTUAL ATTACK REPLACEMENT AND HALF DAMAGE SAVED',a['talenti_giganti_gioco']['last'],flush=True)
  giantpc('stone');p=T('giant-successor-panel');p.get_by_text('Tiro di Pietra · azione bonus',exact=True).click();p.get_by_label('Creatura',exact=True).fill('Orco dimostrativo');p.get_by_label('Distanza (m)').fill('18');p.get_by_label('CA effettiva').fill('30');p.get_by_label('d20',exact=True).fill('20');p.get_by_label('Primo d10 (se colpito)').fill('5');p.get_by_label('Secondo d10 (solo critico)').fill('6');p.get_by_label('Totale TS Forza (se colpito)').fill('13');p.get_by_role('button',name='LANCIA PIETRA').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['bonus'] and a['talenti_giganti_gioco']['last']['damage']==11 and a['talenti_giganti_gioco']['last']['prone'],a
  print('GIANT STONE REAL BONUS MAGIC ATTACK CRITICAL SAVED',a['talenti_giganti_gioco']['last'],flush=True)
  giantpc('frost');T('play-amount').fill('10');T('play-damage').click();T('damage-kind').select_option('visible-hit');T('damage-type').select_option('Tagliente');T('damage-reaction').select_option('giant-frost');p=T('giant-frost-reaction');p.get_by_label('Creatura visibile').fill('Orco dimostrativo');p.get_by_label('Distanza (m)').fill('9');p.get_by_label('d8',exact=True).fill('5');p.get_by_label('Totale TS Costituzione').fill('13');T('apply-resolved-damage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='20' and a['turno_gioco']['reaction'] and a['talenti_giganti_gioco']['last']['damage']==8,a
  print('GIANT FROST ACTUAL INCOMING HIT AND RETALIATION SAVED',a['talenti_giganti_gioco']['last'],flush=True)
  giantpc('cloud');T('play-amount').fill('11');T('play-damage').click();T('damage-kind').select_option('visible-hit');T('damage-type').select_option('Fuoco');T('damage-reaction').select_option('giant-cloud');p=T('giant-cloud-reaction');p.get_by_label('Creatura visibile').fill('Orco dimostrativo');p.get_by_label('Destinazione',exact=True).fill('Dietro il muro');p.get_by_label('Distanza (m)').fill('9');p.get_by_role('checkbox',name='Destinazione visibile').check();p.get_by_role('checkbox',name='Spazio libero').check();T('apply-resolved-damage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='25' and a['turno_gioco']['reaction'] and a['talenti_giganti_gioco']['last']['destination']=='Dietro il muro',a
  print('GIANT CLOUD REAL RESISTANCE AND TELEPORT SAVED',a['talenti_giganti_gioco']['last'],flush=True)
  giantpc('storm');p=T('giant-successor-panel');p.get_by_role('button',name='ATTIVA AURA DEL VORTICE').click();p.get_by_text('Creatura inizia il turno nell’aura',exact=True).click();p.get_by_label('Creatura',exact=True).fill('Orco dimostrativo');p.get_by_label('Distanza (m)').fill('3');p.get_by_role('checkbox',name='Inizia effettivamente il turno').check();p.get_by_label('Totale TS Forza').fill('13');p.get_by_role('button',name='REGISTRA TS',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['bonus'] and a['talenti_giganti_gioco']['stormTargets'][0]['halfSpeed'],a
  T('play-amount').fill('11');T('play-damage').click();T('damage-kind').select_option('other');T('damage-type').select_option('Fulmine');T('apply-resolved-damage').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='25',a
  print('GIANT STORM REAL AURA TARGET SAVE AND RESISTANCE SAVED',a['talenti_giganti_gioco'],flush=True)
  giantpc('hill');p=T('giant-successor-panel');p.get_by_text('Baluardo · reazione',exact=True).click();p.get_by_label('Movimento forzato (m, 0 se solo prono)').fill('3');p.get_by_role('checkbox',name='L’effetto mi renderebbe prono').check();p.get_by_role('button',name='RIMANI FERMO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['turno_gioco']['reaction'] and a['talenti_giganti_gioco']['last']['prevented']==3,a
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click();page.get_by_label('Risultato d10',exact=True).fill('5');page.get_by_role('checkbox',name=re.compile('Ho mangiato durante il riposo')).check();page.get_by_role('button',name='SPENDI DADO VITA').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['pf_attuali']=='42' and a['talenti_giganti_gioco']['mealUsed'] and a['dadi_vita_spesi']['fighter']==1,a
  print('GIANT HILL REAL BULWARK AND SHORT REST MEAL HEALING SAVED',a['pf_attuali'],flush=True)
  # Bigby rune training: actual non-class spell projection, immutable casting
  # ability, real long-rest engraving, independent free use and normal slot.
  catalog.setdefault('feats',[]).append({'id':'feat-rune-carver','name':'Forgiarune','source':src})
  catalog['runeCarverSpells']=[]
  for rid,name,school in [('rune-understand','Comprensione Dei Linguaggi','Divinazione'),('rune-enemy','Camuffare Se Stesso','Illusione')]:
   catalog['runeCarverSpells'].append({'id':'reference:'+rid,'reference_ids':[rid],'referenceOnly':True,'type':'spell','name':name,'source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'1 ora','concentrazione':'No','scuola':school,'gittata':'Incantatore'}})
   catalog['baseSpells']=[r for r in catalog.get('baseSpells',[]) if r['name'].lower()!=name.lower()]
   catalog['subclassSpells']=[r for r in catalog.get('subclassSpells',[]) if r['name'].lower()!=name.lower()]
   catalog['baseSpellAccess']=[r for r in catalog.get('baseSpellAccess',[]) if r['name'].lower()!=name.lower()]
  card['name']='Collaudo locale · Guerriero Mago Forgiarune';card['attributes']={'classe':'Guerriero','sottoclasse':'Campione','livello':4,'livelli_classi':[{'classe':'Guerriero','livello':3,'sottoclasse':'Campione'},{'classe':'Mago','livello':1,'sottoclasse':''}],'regolamento':'2014','for':16,'des':14,'cos':14,'int':16,'sag':10,'car':10,'punti_ferita':'38','pf_attuali':'38','classe_armatura':'15','dadi_vita':'3d10 + 1d6','bonus_competenza':'+2','velocita':'9 m','equipaggiamento':[{'nome':'Anello semplice','magico':False}],'slot_incantesimi':[{'livello':1,'totale':2,'usati':0}]}
  page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('open-level-up').click();T('multiclass-level-choice').select_option('Guerriero');T('ability-advance-mode').select_option('feat');T('ability-advance-feat').select_option('feat-rune-carver');picker=T('rune-carver-picker');picker.get_by_label('Caratteristica da incantatore').select_option('int');T('rune-carver-choice-0').select_option('enemy');T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['talenti'][0]['rune_conosciute']==['enemy'] and a['talenti'][0]['caratteristica_rune']=='int' and str(a['int'])=='16',a
  T('play-tab-rest').click();T('play-long-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  T('play-tab-combat').click();panel=T('rune-carver-panel');engrave=T('rune-carver-engrave');engrave.locator('summary').click();T('rune-carver-object-enemy').select_option('inventory:0:anello semplice');engrave.get_by_role('button',name='INCIDI RUNE').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['forgiarune_gioco']['items'][0]['rune']=='enemy' and a['forgiarune_gioco']['items'][0]['name']=='Anello semplice',a
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Camuffare Se Stesso',exact=False).first.click();expect(living.get_by_text(re.compile('Talento: caratteristica INT, CD 14'))).to_be_visible();living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and any(r['id']=='tf:rune-carver-enemy' and r['usati']==1 for r in a['risorse_gioco']) and all(r['usati']==0 for r in a['slot_incantesimi']),a
  T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Camuffare Se Stesso',exact=False).first.click();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and sum(r['usati'] for r in a['slot_incantesimi'])==1 and any(r['id']=='tf:rune-carver-enemy' and r['usati']==1 for r in a['risorse_gioco']),a
  T('play-tab-rest').click();T('play-long-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
  a=card['attributes'];assert saved.value.ok and a['forgiarune_gioco']['items']==[] and any(r['id']=='tf:rune-carver-enemy' and r['usati']==0 for r in a['risorse_gioco']),a
  print('RUNE CARVER REAL ACQUISITION ENGRAVING FREE AND SLOT CASTS LONG REST SAVED',a['forgiarune_gioco'],flush=True)
  # Eberron & Book of Many Things: independent grants, actual casting events.
  if not any(r['name']=='Guerriero' for r in catalog['classes']):
   catalog['classes'].append({'name':'Guerriero','source':src,'progression':[{'level':5,'label':'Attacco Extra'}]})
  if not any(r['name']=='Campione' and r.get('parent')=='Guerriero' for r in catalog['subclasses']):
   catalog['subclasses'].append({'name':'Campione','parent':'Guerriero','source':src,'id':'fixture-champion','progression':[]})
  for name,id in [('Marchio del Drago Aberrante','feat-mark'),('Cartomante','feat-cart'),('Maestria dei Veleni','feat-poisoner'),('Pistolero','feat-gunner')]:
   catalog.setdefault('feats',[]).append({'name':name,'id':id,'source':src})
  # Reset only synthetic earlier grant records: prior independent fixtures
  # deliberately used different IDs and spell details.
  for key in ('runeCarverSpells','planarFeatSpells','dragonlanceFeatSpells','strixhavenFeatSpells','invocationSpells','spiritSessionSpells'):
   catalog[key]=[r for r in catalog.get(key,[]) if r['name'].lower() not in ('luce','camuffare se stesso','prestidigitazione','velocità')]
  catalog['remainingMagicSpells']=[]
  for name,id,level,school,classes in [('Luce','mark-light',0,'Invocazione',['sorcerer']),('Camuffare Se Stesso','mark-disguise',1,'Illusione',['sorcerer','wizard']),('Prestidigitazione','cart-prest',0,'Trasmutazione',['wizard']),('Velocità','cart-haste',3,'Trasmutazione',['wizard'])]:
   entry={'id':'reference:'+id,'reference_ids':[id],'referenceOnly':True,'type':'spell','name':name,'source':src,'attributes':{'livello':level,'tempo_lancio':'1 azione','durata':'1 minuto' if name=='Velocità' else '1 ora','concentrazione':'Sì' if name=='Velocità' else 'No','scuola':school,'gittata':'Incantatore'}}
   catalog['baseSpells']=[r for r in catalog.get('baseSpells',[]) if r['name'].lower()!=name.lower()]+[entry]
   catalog['subclassSpells']=[r for r in catalog.get('subclassSpells',[]) if r['name'].lower()!=name.lower()]
   catalog['baseSpellAccess']=[r for r in catalog.get('baseSpellAccess',[]) if r['name'].lower()!=name.lower()]+[{'name':name,'spellLevel':level,'classes':classes,'coreIndexed':True}]
   if name=='Prestidigitazione':catalog['remainingMagicSpells'].append(entry)
  base={'classe':'Guerriero','sottoclasse':'Campione','livello':5,'regolamento':'2014','for':16,'des':14,'cos':14,'int':16,'sag':10,'car':10,'punti_ferita':'45','pf_attuali':'45','classe_armatura':'15','dadi_vita':'5d10','bonus_competenza':'+3','velocita':'9 m','equipaggiamento':['Spada Lunga']}
  def fresh(name,attrs):
   card.update({'id':'fixture-card','version':1,'name':'Collaudo locale · '+name,'type':'character','attributes':attrs,'description':'Collaudo con dati fittizi','created_at':'2026-12-31T00:00:00Z','updated_at':'2026-12-31T00:00:00Z','user_id':'fixture-user'})
   page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for()
  def save():
   with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
   assert saved.value.ok
   return card['attributes']
  fresh('Marchio Aberrante',{**base,'livello':4,'livelli_classi':[{'classe':'Guerriero','livello':3,'sottoclasse':'Campione'},{'classe':'Ladro','livello':1,'sottoclasse':''}],'dadi_vita':'3d10 + 1d8'})
  T('open-level-up').click();T('multiclass-level-choice').select_option('Guerriero');T('ability-advance-mode').select_option('feat');T('ability-advance-feat').select_option('feat-mark')
  p=T('aberrant-picker');p.get_by_label('Trucchetto dello Stregone').select_option('mark-light');p.get_by_label('Incantesimo di 1° dello Stregone').select_option('mark-disguise');p.get_by_label('Aspetto del marchio').fill('Spirale');p.get_by_label('Difetto associato').fill('Rumore')
  T('review-multi-level').click()
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and str(a['cos'])=='15' and a['talenti'][0]['incantesimo_marchio']['name']=='Camuffare Se Stesso',a
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Camuffare Se Stesso',exact=False).first.click();d=T('aberrant-die-picker');d.get_by_role('checkbox',name=re.compile('Spendi un Dado Vita')).check();d.get_by_label('Dado Vita della classe').select_option('fighter');d.get_by_label('Risultato effettivo').fill('6');living.get_by_role('button',name=re.compile('LANCIA SENZA SLOT')).click()
  a=save();assert a['marchio_aberrante_gioco']['last']['temporary']==6 and a['dadi_vita_spesi']['fighter']==1 and any(r['id']=='tf:aberrant-mark' and r['usati']==1 for r in a['risorse_gioco']),a
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click();a=save();assert any(r['id']=='tf:aberrant-mark' and r['usati']==0 for r in a['risorse_gioco']),a
  print('ABERRANT MARK REAL ACQUISITION FREE CAST HIT DIE SHORT REST SAVED',flush=True)
  fresh('Cartomante',{**base,'classe':'Mago','sottoclasse':'','livello':6,'dadi_vita':'6d6','talenti':['Cartomante'],'slot_incantesimi':[{'livello':1,'totale':4,'usati':0},{'livello':2,'totale':3,'usati':0},{'livello':3,'totale':3,'usati':0}]})
  T('play-tab-rest').click();T('play-long-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click();a=save()
  T('play-tab-combat').click();p=T('cartomancer-panel');p.locator('summary').click();p.get_by_label('Incantesimo dell’asso').select_option('wizard:cart-haste');p.get_by_role('button',name='CARICA ASSO NASCOSTO').click();a=save();assert a['cartomante_gioco']['ace']['name']=='Velocità',a
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Velocità',exact=False).first.click();living.get_by_role('checkbox',name=re.compile('Asso Nascosto')).check();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save();assert a['cartomante_gioco']['ace'] is None and a['turno_gioco']['bonus'] and sum(r['usati'] for r in a['slot_incantesimi'])==1,a
  print('CARTOMANCER REAL REST IMBUE BONUS CAST AND SLOT SAVED',flush=True)
  # Abstract synthetic tabletop game weapons, no real-world functionality.
  catalog['weapons']=[r for r in catalog.get('weapons',[]) if r['name']!='Spada Lunga']+[{'id':'table-sword','name':'Spada Lunga','source':src,'category':'guerra_mischia','damageDice':'1d8','damageType':'tagliente','properties':'Versatile'}]
  catalog['weapons'].append({'id':'table-ranged','name':'Arma immaginaria','source':src,'category':'guerra_distanza','damageDice':'1d6','damageType':'perforante','properties':'Ricarica','firearm':True,'loading':True,'ammunition':True})
  fresh('Maestria dei Veleni',{**base,'talenti':['Maestria dei Veleni']});T('play-tab-combat').click();p=T('poisoner-panel');p.locator('summary').click()
  for label in ('Strumenti di gioco disponibili','Spese 50 monete d’oro del personaggio','Ora di attività di gioco completata'):p.get_by_role('checkbox',name=label).check()
  p.get_by_role('button',name='REGISTRA DOSI DI GIOCO').click();a=save();assert a['maestria_veleni_gioco']['doses']==3,a
  p.get_by_label('Arma o munizione dell’equipaggiamento').select_option('table-sword');p.get_by_role('button',name='PREPARA DOSE · AZIONE BONUS').click();a=save();assert a['maestria_veleni_gioco']['doses']==2 and a['turno_gioco']['bonus'],a
  combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('table-sword');combat.get_by_label('Esito del tiro').select_option('hit')
  p=T('poisoner-hit');p.get_by_label('Creatura colpita').fill('Creatura fittizia');p.get_by_label('L’attacco ha inflitto danni?').select_option('true');p.get_by_label('TS Costituzione della creatura · CD 14').select_option('failure');p.get_by_label('Dado d8 #1').fill('3');p.get_by_label('Dado d8 #2').fill('5');p.get_by_label('Difesa della creatura').select_option('resistant')
  combat.get_by_role('button',name=re.compile('REGISTRA ESITO')).click();a=save();assert a['maestria_veleni_gioco']['last']['damage']==8 and a['maestria_veleni_gioco']['last']['resistanceIgnored'] and not a['maestria_veleni_gioco']['coats'],a
  print('POISONER REAL GAME DOSES BONUS ATTACK SAVE AND RESISTANCE SAVED',flush=True)
  fresh('Pistolero',{**base,'talenti':['Pistolero'],'equipaggiamento':['Arma immaginaria']});T('play-tab-combat').click();combat=T('combat-attack-panel')
  for i in range(2):
   combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click();combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option('table-ranged');combat.get_by_label('Esito del tiro').select_option('hit')
   combat.get_by_role('button',name=re.compile('REGISTRA ESITO')).click()
  a=save();assert len(a['turno_gioco']['attacks'])==2 and all(r['attackProficiency']==3 for r in a['turno_gioco']['attacks']),a
  print('GUNNER REAL GAME PROFICIENCY AND BOTH ATTACKS SAVED',flush=True)
  assert not errors,errors
  # Reviewed 2014 PHB social talents and the actual first combat turn.
  base={'classe':'Ladro','sottoclasse':'','livello':5,'regolamento':'2014','for':14,'des':16,'cos':14,'int':14,'sag':16,'car':16,'punti_ferita':'40','pf_attuali':'40','classe_armatura':'15','dadi_vita':'5d8','bonus_competenza':'+3','velocita':'9 m','competenze':['Inganno'],'linguaggi':['Comune','Silvano'],'equipaggiamento':['Stocco']}
  def fresh90(name,attrs):
   card.update({'id':'fixture-card','version':1,'name':'Collaudo locale · '+name,'type':'character','attributes':attrs,'description':'Collaudo con dati fittizi','created_at':'2026-12-31T00:00:00Z','updated_at':'2026-12-31T00:00:00Z','user_id':'fixture-user'})
   page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-combat').click();page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click()
  def save90():
   with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
   assert saved.value.ok
   return card['attributes']
  fresh90('Attore Osservatore',{**base,'talenti':['Attore','Osservatore']})
  p=T('actor-voices');p.locator('summary').click();p.get_by_label('Nome della persona o creatura').fill('Personaggio fittizio');p.get_by_label('Secondi effettivamente ascoltati').fill('60');p.get_by_role('button',name='REGISTRA VOCE O VERSO').click();a=save90();assert a['attore_gioco']['voices'][0]['name']=='Personaggio fittizio',a
  page.get_by_label('Tipo di tiro').select_option('skill');page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Inganno')
  page.get_by_role('checkbox',name='Imitazione di voce o verso ascoltato').check();page.locator('label').filter(has_text=re.compile(r'^Voce o verso')).locator('select').first.select_option('Personaggio fittizio');page.get_by_label('Ascoltatore',exact=True).fill('Ascoltatore fittizio');page.get_by_label('Totale effettivo Intuizione dell’ascoltatore').fill('25')
  page.get_by_label('Risultato naturale del d20',exact=True).fill('12');page.get_by_label('Secondo d20',exact=True).fill('16');expect(T('check-result')).to_contain_text('22');page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click();a=save90();assert a['attore_gioco']['last']['detected'] and a['attore_gioco']['last']['deception']==22,a
  p=T('observant-lips');p.locator('summary').click();p.get_by_label('Creatura che parla').fill('Personaggio fittizio');p.locator('label').filter(has_text=re.compile(r'^Lingua')).locator('select').first.select_option('Comune');p.get_by_role('checkbox',name='Vedo la bocca della creatura').check();p.get_by_role('checkbox',name='La creatura sta parlando').check();p.get_by_role('button',name='REGISTRA LETTURA DELLE LABBRA').click();a=save90();assert a['osservatore_gioco']['last']['understood'],a
  print('ACTOR REAL OPPOSED CHECK AND OBSERVANT LIP READING SAVED',flush=True)
  fresh90('Allerta',{**base,'talenti':['Allerta']});page.get_by_label('Tipo di tiro').select_option('initiative');assert page.get_by_label('Sorpresa all’inizio del combattimento').count()==0
  page.get_by_label('Risultato naturale del d20',exact=True).fill('12');expect(T('check-result')).to_contain_text('Allerta +5');page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click();a=save90();assert not a.get('turno_gioco',{}).get('surprised'),a
  T('play-amount').fill('5');T('play-damage').click();T('damage-kind').select_option('unseen-hit');T('damage-type').select_option('Tagliente');T('incoming-attack-mode').select_option('advantage');page.get_by_role('checkbox',name='C’è una diversa causa effettiva di vantaggio').check();T('apply-resolved-damage').click();a=save90();assert str(a['pf_attuali'])=='35',a
  print('ALERT REAL INITIATIVE AND OTHER ADVANTAGE PRESERVED',flush=True)
  if not any(r['name']=='Barbaro' for r in catalog['classes']):catalog['classes'].append({'name':'Barbaro','source':src,'progression':[{'level':7,'label':'Istinto Ferino'}]})
  if not any(r['name']=='Cammino del Berserker' for r in catalog['subclasses']):catalog['subclasses'].append({'name':'Cammino del Berserker','parent':'Barbaro','source':src,'id':'berserker','progression':[]})
  fresh90('Istinto Ferino',{**base,'classe':'Barbaro','sottoclasse':'Cammino del Berserker','livello':7,'dadi_vita':'7d12'})
  page.get_by_label('Tipo di tiro').select_option('initiative');page.locator('label').filter(has_text=re.compile(r'^Sorpresa all’inizio')).locator('select').first.select_option('yes');page.get_by_label('Risultato naturale del d20',exact=True).fill('9');page.get_by_label('Secondo d20',exact=True).fill('15');page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click();a=save90();assert a['turno_gioco']['surprised'],a
  T('class-open-rage').click();T('class-use-rage').click();a=save90();assert not a['turno_gioco'].get('surprised') and a['turno_gioco']['bonus'],a
  print('FERAL INSTINCT FIRST-TURN RAGE REMOVES SURPRISE',flush=True)
  # Warlock senses, real actions, actual familiar and multiclass healing.
  for cls in ('Warlock','Guerriero'):
   if not any(r['name']==cls for r in catalog['classes']):catalog['classes'].append({'name':cls,'source':src,'progression':[]})
  base={'classe':'Warlock','sottoclasse':'L’Immondo','livello':15,'regolamento':'2014','for':14,'des':16,'cos':14,'int':14,'sag':16,'car':18,'punti_ferita':'80','pf_attuali':'20','classe_armatura':'15','dadi_vita':'15d8','bonus_competenza':'+5','velocita':'9 m','competenze':['Percezione'],'linguaggi':['Comune'],'equipaggiamento':['Stocco'],'suppliche_conosciute':['devil','rune-eyes','witch-sight','voice-chain','gaze-two-minds','ghost-gaze','gift-depths'],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['chain']},'short':False,'long':False}}
  def fresh91(name,attrs):
   card.clear();card.update({'id':'fixture-card','version':1,'name':'Collaudo locale · '+name,'type':'character','attributes':attrs,'description':'Collaudo con dati fittizi','created_at':'2026-12-31T00:00:00Z','updated_at':'2026-12-31T00:00:00Z','user_id':'fixture-user'})
   page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-combat').click()
  def save91():
   with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
   assert saved.value.ok
   return card['attributes']
  fresh91('Oltre l’oscurità',base);p=T('warlock-invocation-actions');p.wait_for()
  p.get_by_test_id('invocation-action-select').select_option('read-runes');p.get_by_label('Scrittura effettiva (nome o riferimento)').fill('Iscrizione dimostrativa');p.get_by_role('checkbox',name='Scrittura visibile').check();p.get_by_test_id('invocation-action-apply').click();a=save91();assert a['suppliche_percezioni_gioco']['last']['canRead'],a
  p.get_by_test_id('invocation-action-select').select_option('true-shape');p.get_by_label('Nome della creatura').fill('Creatura dimostrativa');p.get_by_label('Tipo confermato dal Master').select_option('illusion');p.get_by_label('Distanza in metri').fill('9');p.get_by_role('checkbox',name='Entro linea di vista').check();p.get_by_test_id('invocation-action-apply').click();a=save91();assert a['suppliche_percezioni_gioco']['last']['revealTrueForm'],a
  page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('skill');page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Percezione');s=T('warlock-perception');s.get_by_label('Senso effettivamente richiesto').select_option('sight');s.get_by_role('checkbox',name='La prova dipende dalla vista nell’oscurità (nessun altro senso)').check();s.get_by_label('Distanza nell’oscurità (m)').fill('37');expect(page.get_by_text('La prova visiva fallisce nell’oscurità non percepita.',exact=True)).to_be_visible();s.get_by_label('Distanza nell’oscurità (m)').fill('36');expect(page.get_by_text('La prova visiva fallisce nell’oscurità non percepita.',exact=True)).to_have_count(0)
  print('DEVIL SIGHT AT EXACT RANGE, RUNE AND TRUE SHAPE SAVED',flush=True)
  p.get_by_test_id('invocation-action-select').select_option('voice-chain');p.get_by_label('Utilizzo').select_option('perceive');p.get_by_label('Nome del famiglio').fill('Nox');p.get_by_role('checkbox',name='Famiglio effettivamente presente').check();p.get_by_role('checkbox',name='Sullo stesso piano di esistenza').check();p.get_by_test_id('invocation-action-apply').click();a=save91();assert a['turno_gioco']['action'] and a['voce_catena_gioco']['familiar']=='Nox',a
  expect(p.get_by_text(re.compile('Sensi condivisi con Nox'))).to_be_visible();T('turn-next-round').click();expect(p.get_by_text(re.compile('Sensi condivisi con Nox'))).to_have_count(0)
  p.get_by_test_id('invocation-action-select').select_option('ghost');p.get_by_test_id('invocation-action-apply').click();a=save91();assert any(x['id']=='tf:invocation:ghost-gaze' and x['concentration'] for x in a['effetti_attivi']),a
  p.get_by_test_id('invocation-action-select').select_option('ghost-inspect');p.get_by_label('Oggetto / ostacolo solido').fill('Muro dimostrativo');p.get_by_label('Distanza in metri').fill('9');p.get_by_role('checkbox',name='Ostacolo effettivamente solido').check();p.get_by_test_id('invocation-action-apply').click();a=save91();assert a['suppliche_percezioni_gioco']['last']['canSeeThrough'],a
  move=page.locator('details').filter(has=page.get_by_text('Movimento e salti',exact=True));move.locator('summary').click();move.get_by_role('checkbox',name='Movimento a nuoto').check();move.get_by_label('Distanza sul terreno (m)').fill('3');expect(move.get_by_text('Costo del movimento: 3 m',exact=True)).to_be_visible()
  print('FAMILIAR PERCEPTION, GHOST GAZE, AND UNDERWATER MOVEMENT VERIFIED',flush=True)
  fresh91('Dono degli Imperituri',{**base,'classe':'Guerriero','sottoclasse':'','livello':6,'livelli_classi':[{'classe':'Guerriero','livello':3,'sottoclasse':''},{'classe':'Warlock','livello':3,'sottoclasse':'L’Immondo'}],'suppliche_conosciute':['gift-ever-living'],'dadi_vita':'3d10 + 3d8','bonus_competenza':'+3'});p=T('warlock-invocation-actions');p.get_by_test_id('invocation-action-select').select_option('distance');p.get_by_label('Famiglio effettivamente presente').fill('Nox');p.get_by_label('Distanza in metri').fill('30');p.get_by_test_id('invocation-action-apply').click();T('class-open-second-wind').click();expect(T('class-feature-second-wind')).to_contain_text('d10 di cura massimizzato a 10');T('class-use-second-wind').click();a=save91();assert str(a['pf_attuali'])=='33' and a['turno_gioco']['bonus'],a
  print('CROSS-CLASS SECOND WIND AUTOMATIC HEALING SAVED',flush=True)
  fresh91('Aspetto della Luna',{**base,'suppliche_conosciute':['aspect-moon'],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['tome']},'short':False,'long':False}});T('play-tab-rest').click();T('play-long-rest').click();expect(T('aspect-moon-rest')).to_be_visible()
  print('ASPECT OF THE MOON LONG REST',flush=True)
  # Starry Chalice + Gift of the Ever-Living; actual multiclass saved and rule guard.
  for cls in ('Warlock','Guerriero'):
   if not any(r['name']==cls for r in catalog['classes']):catalog['classes'].append({'name':cls,'source':src,'progression':[]})
  # Isolate this disposable spell reference from earlier same-name fixture spells.
  for key in ('baseSpells','spells','subclassSpells','baseSpellAccess','spellAccess'):
   if isinstance(catalog.get(key),list):catalog[key]=[r for r in catalog[key] if r.get('name')!='Cura Ferite']
  cure={'id':'fixture-v92-cure','name':'Cura Ferite','type':'spell','source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'Istantanea'}};catalog['baseSpells'].append(cure);catalog['baseSpellAccess'].append({'name':'Cura Ferite','spellLevel':1,'classes':['druid'],'coreIndexed':True})
  base92={'classe':'Druido','sottoclasse':'Circolo delle Stelle','livello':9,'livelli_classi':[{'classe':'Druido','livello':6,'sottoclasse':'Circolo delle Stelle'},{'classe':'Warlock','livello':3,'sottoclasse':'L’Immondo'}],'regolamento':'2014','for':14,'des':16,'cos':14,'int':14,'sag':16,'car':16,'punti_ferita':'80','pf_attuali':'20','classe_armatura':'15','dadi_vita':'9d8','bonus_competenza':'+4','velocita':'9 m','incantesimi':[{'nome':'Cura Ferite','classe_incantatrice':'druid','livello_incantesimo':1,'preparato':True,'reference_id':'fixture-v92-cure'}],'slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'},{'livello':2,'totale':3,'usati':0,'recupero':'lungo'},{'livello':3,'totale':3,'usati':0,'recupero':'lungo'},{'livello':2,'totale':2,'usati':0,'recupero':'breve','origine':'tf:pact'}],'suppliche_conosciute':['gift-ever-living'],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['chain']},'short':False,'long':False}}
  def fresh92(name,attrs):
   card.clear();card.update({'id':'fixture-card','version':1,'name':'Collaudo locale · '+name,'type':'character','attributes':attrs,'description':'Collaudo con dati fittizi','created_at':'2026-12-31T00:00:00Z','updated_at':'2026-12-31T00:00:00Z','user_id':'fixture-user'})
   page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-combat').click()
  def save92():
   with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
   assert saved.value.ok
   return card['attributes']
  fresh92('Druido Stelle Warlock Catena',base92);p=T('warlock-invocation-actions');p.get_by_test_id('invocation-action-select').select_option('distance');p.get_by_label('Famiglio effettivamente presente').fill('Nox');p.get_by_label('Distanza in metri').fill('30');p.get_by_test_id('invocation-action-apply').click();T('starry-open').click();T('starry-select-chalice').click();T('starry-activate').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Cura Ferite',exact=False).first.click();living.locator('label').filter(has_text=re.compile(r'^Guarigione')).locator('select').first.select_option('self');cp=living.get_by_role('heading',name='Calice · cura aggiuntiva').locator('..');cp.locator('label').filter(has_text=re.compile(r'^Bersaglio')).locator('select').select_option('self');expect(cp.get_by_text('Dono degli Imperituri: dadi del Calice massimizzati.')).to_be_visible();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save92();assert str(a['pf_attuali'])=='42' and a['turno_gioco']['action'],a
  print('STARRY DRUID / WARLOCK SELF SPELL AND CHALICE HEAL AUTOMATICALLY SAVED',flush=True)
  fresh92('Vista del Diavolo in difesa',{**{k:v for k,v in base92.items() if k!='livelli_classi'},'classe':'Warlock','livello':3,'sottoclasse':'L’Immondo','suppliche_conosciute':['devil'],'slot_incantesimi':[],'incantesimi':[],'dadi_vita':'3d8','bonus_competenza':'+2'});T('play-amount').fill('5');T('play-damage').click();T('damage-kind').select_option('unseen-hit');T('damage-type').select_option('Tagliente');p=T('devil-incoming');p.get_by_role('checkbox',name='L’unico ostacolo alla vista dell’attaccante è l’oscurità').check();p.get_by_label('Distanza effettiva dell’attaccante (m)').fill('36');expect(T('apply-resolved-damage')).to_be_disabled();expect(page.get_by_text(re.compile('l’attaccante entro 36 m nell’oscurità è visibile'))).to_be_visible();p.get_by_label('Distanza effettiva dell’attaccante (m)').fill('37');T('apply-resolved-damage').click();a=save92();assert str(a['pf_attuali'])=='15',a
  print('DEVIL SIGHT CORRECTLY BLOCKS CONTRADICTORY INCOMING HIT',flush=True)
  # Actual Pact familiar permissions, independent reaction and verified attacks.
  for cls in ('Warlock','Guerriero'):
   if not any(r['name']==cls for r in catalog['classes']):catalog['classes'].append({'name':cls,'source':src,'progression':[{'level':5,'label':'Attacco Extra'}] if cls=='Guerriero' else []})
  # Isolate touch spell from earlier synthetic references.
  for key in ('baseSpells','spells','subclassSpells','baseSpellAccess','spellAccess'):
   if isinstance(catalog.get(key),list):catalog[key]=[r for r in catalog[key] if r.get('name')!='Cura Ferite']
  cure93={'id':'fixture-v93-cure','name':'Cura Ferite','type':'spell','source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'Istantanea','gittata':'Contatto'}};catalog['baseSpells'].append(cure93);catalog['baseSpellAccess'].append({'name':'Cura Ferite','spellLevel':1,'classes':['druid'],'coreIndexed':True})
  base93={'classe':'Guerriero','livello':8,'livelli_classi':[{'classe':'Guerriero','livello':5,'sottoclasse':''},{'classe':'Warlock','livello':3,'sottoclasse':'L’Immondo'}],'regolamento':'2014','for':14,'des':16,'cos':14,'int':14,'sag':16,'car':16,'punti_ferita':'80','pf_attuali':'20','classe_armatura':'15','dadi_vita':'5d10 + 3d8','bonus_competenza':'+3','velocita':'9 m','suppliche_conosciute':['gift-ever-living'],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['chain']},'short':False,'long':False}}
  def fresh93(name,attrs):
   card.clear();card.update({'id':'fixture-card','version':1,'name':'Collaudo locale · '+name,'type':'character','attributes':attrs,'description':'Collaudo con dati fittizi','created_at':'2026-12-31T00:00:00Z','updated_at':'2026-12-31T00:00:00Z','user_id':'fixture-user'})
   page.goto(origin+'/carta/fixture-card/scheda');T('character-sheet').wait_for();T('play-tab-combat').click()
  def save93():
   with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('play-save').click()
   assert saved.value.ok
   return card['attributes']
  def familiar93(form='Imp'):
   p=T('warlock-invocation-actions');p.get_by_test_id('invocation-action-select').select_option('distance');p.get_by_label('Famiglio effettivamente presente').fill('Nox');p.locator('label').filter(has_text=re.compile(r'^Forma effettiva')).locator('select').select_option(form);p.get_by_label('Distanza in metri').fill('3');p.get_by_test_id('invocation-action-apply').click();return p
  fresh93('Patto Catena e Attacco Extra',base93);p=familiar93();p.get_by_test_id('invocation-action-select').select_option('pact-attack');p.get_by_label('Nome della creatura').fill('Creatura fittizia');f=T('pact-familiar-attack-facts');f.get_by_label('Distanza dal famiglio (m)').fill('1.5');f.get_by_label('CA effettiva del bersaglio').fill('18');f.get_by_label('d20 effettivo').fill('20');f.get_by_label('Danno d4 1').fill('2');f.get_by_label('Danno d4 2').fill('4');f.get_by_label('TS Costituzione effettivo · CD 11').fill('11')
  for i,val in enumerate(('3','4','4'),1):f.get_by_label('Veleno d6 '+str(i)).fill(val)
  expect(T('pact-familiar-attack-result')).to_contain_text('9 danni perforante · 5 veleno');p.get_by_role('checkbox',name='Il famiglio effettua un attacco contro questo bersaglio').check();p.get_by_test_id('invocation-action-apply').click();a=save93();assert a['suppliche_azioni_gioco']['last']['result']['physical']==9 and a['suppliche_azioni_gioco']['last']['result']['poison']['damage']==5 and a['suppliche_azioni_gioco']['familiar']['reactionUsed'] and not a['turno_gioco']['reaction'] and a['turno_gioco']['attacks'][0]['pactFamiliarAttack'],a
  expect(T('pact-familiar-reaction')).to_contain_text('utilizzata');p.get_by_test_id('invocation-action-select').select_option('familiar-lifecycle');p.locator('label').filter(has_text=re.compile(r'^Evento effettivo')).locator('select').select_option('turn-start');p.get_by_test_id('invocation-action-apply').click();expect(T('pact-familiar-reaction')).to_contain_text('disponibile');T('turn-next-round').click();p.get_by_test_id('invocation-action-select').select_option('familiar-lifecycle');p.locator('label').filter(has_text=re.compile(r'^Evento effettivo')).locator('select').select_option('stow');p.get_by_test_id('invocation-action-apply').click();a=save93();assert a['suppliche_azioni_gioco']['familiar']['presence']=='stowed' and a['turno_gioco']['action'],a
  T('turn-next-round').click();p.get_by_test_id('invocation-action-select').select_option('familiar-lifecycle');p.locator('label').filter(has_text=re.compile(r'^Evento effettivo')).locator('select').select_option('recall');p.get_by_label('Distanza in metri').fill('9');p.get_by_role('checkbox',name='Spazio libero entro 9 m').check();p.get_by_test_id('invocation-action-apply').click();a=save93();assert a['suppliche_azioni_gioco']['familiar']['presence']=='present' and a['suppliche_azioni_gioco']['familiar']['distance']==9,a
  T('turn-next-round').click();p.get_by_test_id('invocation-action-select').select_option('voice-chain');p.locator('label').filter(has_text=re.compile(r'^Utilizzo')).locator('select').select_option('perceive');p.get_by_label('Nome del famiglio').fill('Nox');p.get_by_role('checkbox',name='Famiglio effettivamente presente').check();p.get_by_role('checkbox',name='Sullo stesso piano di esistenza').check();p.get_by_test_id('invocation-action-apply').click();a=save93();assert a['voce_catena_gioco']['familiar']=='Nox' and a['turno_gioco']['action'],a
  print('PACT CHAIN CRITICAL AND POISON, INDEPENDENT REACTION, STOW RECALL AND BASE SENSES SAVED',flush=True)
  druid93={**base93,'classe':'Druido','sottoclasse':'Circolo delle Stelle','livello':9,'livelli_classi':[{'classe':'Druido','livello':6,'sottoclasse':'Circolo delle Stelle'},{'classe':'Warlock','livello':3,'sottoclasse':'L’Immondo'}],'incantesimi':[{'nome':'Cura Ferite','classe_incantatrice':'druid','livello_incantesimo':1,'preparato':True,'reference_id':'fixture-v93-cure'}],'slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'},{'livello':2,'totale':3,'usati':0,'recupero':'lungo'},{'livello':3,'totale':3,'usati':0,'recupero':'lungo'},{'livello':2,'totale':2,'usati':0,'recupero':'breve','origine':'tf:pact'}],'dadi_vita':'9d8','bonus_competenza':'+4'}
  fresh93('Contatto tramite Catena',druid93);p=familiar93();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Cura Ferite',exact=False).first.click();living.locator('label').filter(has_text=re.compile(r'^Guarigione')).locator('select').first.select_option('self');d=living.get_by_text('Incantesimo a contatto tramite famiglio del Patto',exact=True).locator('..');d.locator('summary').click();d.get_by_role('checkbox',name='Usa la reazione del famiglio').check();d.get_by_label('Bersaglio del famiglio del Patto').fill('Te stesso');d.get_by_role('checkbox',name='Il famiglio tocca effettivamente il bersaglio').check();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();assert str(a['pf_attuali'])=='31' and a['suppliche_azioni_gioco']['familiar']['reactionUsed'] and a['suppliche_azioni_gioco']['last']['event']=='touch' and not a['turno_gioco']['reaction'],a
  print('MULTICLASS TOUCH CAST THROUGH REAL FAMILIAR REACTION SAVED',flush=True)
  ghost93={**{k:v for k,v in base93.items() if k!='livelli_classi'},'classe':'Warlock','livello':7,'sottoclasse':'L’Immondo','suppliche_conosciute':['ghost-gaze'],'dadi_vita':'7d8'};fresh93('Sguardo Fantasma',ghost93);p=T('warlock-invocation-actions');p.get_by_test_id('invocation-action-select').select_option('ghost');p.get_by_test_id('invocation-action-apply').click();page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('skill');page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Percezione');s=T('warlock-perception');s.get_by_label('Senso effettivamente richiesto').select_option('sight');s.get_by_role('checkbox',name='La prova dipende dalla vista nell’oscurità (nessun altro senso)').check();s.get_by_role('checkbox',name='Oscurità non magica').check();s.get_by_label('Distanza nell’oscurità (m)').fill('9');page.get_by_label('Risultato naturale del d20',exact=True).fill('16');page.get_by_label('Secondo d20',exact=True).fill('7');expect(T('check-result')).to_contain_text('7');s.get_by_label('Distanza nell’oscurità (m)').fill('9.1');expect(page.get_by_text('La prova visiva fallisce nell’oscurità non percepita.',exact=True).first).to_be_visible();s.get_by_label('Distanza nell’oscurità (m)').fill('9');s.get_by_role('checkbox',name='Oscurità non magica').uncheck();expect(page.get_by_text('La prova visiva fallisce nell’oscurità non percepita.',exact=True).first).to_be_visible()
  print('GHOST GAZE ORDINARY VS MAGICAL DARKNESS, EXACT RANGE AND PERCEPTION DISADVANTAGE VERIFIED',flush=True)
  # Investment is allocated to the actual familiar, then Attack and health resolve in its own ledger.
  base94={**base93,'livello':10,'livelli_classi':[{'classe':'Guerriero','livello':5,'sottoclasse':''},{'classe':'Warlock','livello':5,'sottoclasse':'L’Immondo'}],'suppliche_conosciute':['investment-chain','gift-ever-living'],'bonus_competenza':'+4','dadi_vita':'5d10 + 5d8'}
  fresh93('Investitura del Signore delle Catene',base94);p=T('warlock-invocation-actions');p.get_by_test_id('invocation-action-select').select_option('familiar');p.get_by_label('Famiglio effettivamente evocato').fill('Nox');p.get_by_label('Forma effettiva (facoltativa se già registrata)').select_option('Imp');p.get_by_label('Velocità concessa al lancio (12 m)').select_option('fly');p.get_by_label('Distanza in metri').fill('3');p.get_by_test_id('invocation-action-apply').click();expect(T('pact-familiar-stats')).to_contain_text('PF 10/10 · CA 13');expect(T('pact-familiar-stats')).to_contain_text('volo 12 m');expect(T('pact-familiar-stats')).to_contain_text('Investitura attiva')
  p.get_by_test_id('invocation-action-select').select_option('familiar-attack');p.get_by_label('Nome della creatura').fill('Orco fittizio');p.get_by_test_id('invocation-action-apply').click();expect(T('pact-familiar-command')).to_contain_text('Orco fittizio');a=save93();assert a['turno_gioco']['bonus'] and not a['turno_gioco']['reaction'] and not a['turno_gioco']['action'] and a['suppliche_azioni_gioco']['familiar']['pendingAttack']['target']=='Orco fittizio',a
  p.get_by_test_id('invocation-action-select').select_option('familiar-lifecycle');p.get_by_label('Evento effettivo').select_option('turn-start');p.get_by_test_id('invocation-action-apply').click();p.get_by_test_id('invocation-action-select').select_option('familiar-command-resolve');f=T('pact-familiar-attack-facts');f.get_by_label('Distanza dal famiglio (m)').fill('1');f.get_by_label('CA effettiva del bersaglio').fill('10');f.get_by_label('d20 effettivo').fill('12');f.get_by_label('Danno d4 1').fill('3');f.get_by_label('TS Costituzione effettivo · CD 15').fill('14');f.get_by_label('Veleno d6 1').fill('3');f.get_by_label('Veleno d6 2').fill('3');f.get_by_label('Veleno d6 3').fill('4');expect(T('pact-familiar-attack-result')).to_contain_text('6 danni perforante · 10 veleno');p.get_by_test_id('invocation-action-apply').click();a=save93();assert a['suppliche_azioni_gioco']['last']['event']=='command-attack' and a['suppliche_azioni_gioco']['last']['result']['magical'] and a['suppliche_azioni_gioco']['familiar']['pendingAttack'] is None and not a['turno_gioco']['reaction'] and not a['turno_gioco']['action'],a;expect(T('pact-familiar-reaction')).to_contain_text('disponibile')
  p.get_by_test_id('invocation-action-select').select_option('familiar-health');p.locator('label').filter(has_text=re.compile(r'^Evento')).locator('select').select_option('damage');p.get_by_label('Quantità effettiva').fill('9');p.get_by_label('Tipo del danno').select_option('freddo');p.get_by_role('checkbox',name='Usa la reazione del Warlock (Investitura)').check();p.get_by_test_id('invocation-action-apply').click();expect(T('pact-familiar-stats')).to_contain_text('PF 6/10');a=save93();assert a['suppliche_azioni_gioco']['last']['damage']==4 and a['turno_gioco']['reaction'] and str(a['pf_attuali'])=='20',a;expect(T('pact-familiar-reaction')).to_contain_text('disponibile')
  p.locator('label').filter(has_text=re.compile(r'^Evento')).locator('select').select_option('damage');p.get_by_label('Quantità effettiva').fill('99');p.get_by_label('Tipo del danno').select_option('fuoco');p.get_by_test_id('invocation-action-apply').click();expect(T('pact-familiar-stats')).to_contain_text('PF 6/10');a=save93();assert a['suppliche_azioni_gioco']['last']['immune'] and a['suppliche_azioni_gioco']['last']['damage']==0,a
  p.locator('label').filter(has_text=re.compile(r'^Evento')).locator('select').select_option('damage');p.get_by_label('Quantità effettiva').fill('6');p.get_by_label('Tipo del danno').select_option('forza');p.get_by_test_id('invocation-action-apply').click();a=save93();assert a['suppliche_azioni_gioco']['familiar'] is None and a['suppliche_azioni_gioco']['last']['hpAfter']==0 and str(a['pf_attuali'])=='20',a;expect(T('pact-familiar-stats')).to_have_count(0)
  print('INVESTMENT ACTUAL FAMILIAR TURN COMMAND, MAGIC DC, INDEPENDENT HP AND REACTIONS, IMMUNITY AND NONSTACKING RESISTANCE SAVED',flush=True)
  # The book must be physically present; written reply fades from the page after one minute.
  sending95={'id':'fixture-v95-sending','name':'Inviare','type':'spell','source':src,'attributes':{'livello':3,'tempo_lancio':'1 azione','durata':'1 round','gittata':'Illimitata'}};fam95={'id':'fixture-v95-familiar','name':'Trova Famiglio','type':'spell','source':src,'attributes':{'livello':1,'tempo_lancio':'1 ora','durata':'Istantanea','gittata':'3 m','rituale':True}}
  for key in ('baseSpells','spells','subclassSpells','baseSpellAccess','spellAccess'):
   if isinstance(catalog.get(key),list):catalog[key]=[r for r in catalog[key] if r.get('name') not in ('Inviare','Trova Famiglio')]
  catalog['baseSpells'] += [sending95,fam95];catalog['baseSpellAccess'] += [{'name':'Inviare','spellLevel':3,'classes':['wizard'],'coreIndexed':True},{'name':'Trova Famiglio','spellLevel':1,'classes':['wizard'],'coreIndexed':True}]
  tome95={**{k:v for k,v in base93.items() if k!='livelli_classi'},'classe':'Warlock','livello':9,'sottoclasse':'L’Immondo','suppliche_conosciute':['far-scribe','gift-protectors'],'dadi_vita':'9d8','bonus_competenza':'+4','slot_incantesimi':[{'livello':5,'totale':2,'usati':0,'recupero':'breve','origine':'tf:pact'}],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['tome']},'short':False,'long':False}}
  fresh93('Tomo e Scrittura Lontana',tome95);p=T('warlock-pact-panel');p.get_by_label('Libro delle Ombre').select_option('away');expect(p.get_by_text('I trucchetti e i rituali del Libro non sono utilizzabili finché non lo hai con te.')).to_be_visible();a=save93();assert a['privilegi_classe_gioco']['items']['warlock-tome-presence']==['away'];p.get_by_label('Libro delle Ombre').select_option('carried');w=T('warlock-invocation-actions');w.get_by_test_id('invocation-action-select').select_option('scribe');w.get_by_label('Nome da iscrivere o cancellare').fill('Alleato fittizio');w.get_by_role('checkbox',name='Creatura consenziente, nome scritto con la sua azione').check();w.get_by_test_id('invocation-action-apply').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Inviare',exact=False).first.click();i=T('invocation-cast');i.get_by_label('Nome nella pagina del Tomo').select_option('Alleato fittizio');i.get_by_label('Messaggio scritto nel Tomo (massimo 25 parole)').fill('Ci vediamo al ponte.');i.get_by_label('Piano effettivo del destinatario').select_option('same');i.get_by_role('button',name=re.compile('LANCIA CON SCRITTURA LONTANA')).click();a=save93();assert a['slot_incantesimi'][0]['usati']==0 and a['suppliche_azioni_gioco']['scribeMessages'][0]['message']=='Ci vediamo al ponte.',a
  T('play-tab-combat').click();w=T('warlock-invocation-actions');w.get_by_test_id('invocation-action-select').select_option('scribe-reply');w.get_by_label('Messaggio effettivo').select_option('0');w.get_by_label('Risposta effettiva (massimo 25 parole)').fill('Arrivo subito con la compagnia, ma il ponte vicino alla torre è chiuso; aspettateci davanti alla grande quercia.');w.get_by_test_id('invocation-action-apply').click();expect(T('far-scribe-page')).to_contain_text('Arrivo subito con la compagnia, ma il ponte vicino alla torre è chiuso; aspettateci davanti alla grande quercia. (10 round)');a=save93();assert a['suppliche_azioni_gioco']['scribeMessages'][0]['remaining']==10,a
  for _ in range(10):T('turn-next-round').click()
  expect(T('far-scribe-page')).to_have_count(0);a=save93();assert not a['suppliche_azioni_gioco']['scribeMessages'],a
  p=T('warlock-pact-panel');p.get_by_label('Libro delle Ombre').select_option('lost');p.get_by_label('Minuti effettivi del rituale di sostituzione').fill('59');expect(p.get_by_role('button',name='RITUALE COMPLETATO · SOSTITUISCI')).to_be_disabled();p.get_by_label('Minuti effettivi del rituale di sostituzione').fill('60');p.get_by_role('button',name='RITUALE COMPLETATO · SOSTITUISCI').click();expect(p.get_by_label('Libro delle Ombre')).to_have_value('carried');a=save93();assert not a['suppliche_azioni_gioco']['scribe'] and a['privilegi_classe_gioco']['items']['warlock-tome-presence']==['carried'],a
  print('TOME POSSESSION, FAR SCRIBE WRITTEN MESSAGE AND ACTUAL REPLY EXPIRE, REPLACEMENT DESTROYS OLD PAGE SAVED',flush=True)
  chain95={**tome95,'livello':3,'dadi_vita':'3d8','bonus_competenza':'+2','suppliche_conosciute':[],'slot_incantesimi':[{'livello':2,'totale':2,'usati':0,'recupero':'breve','origine':'tf:pact'}],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['chain']},'short':False,'long':False}}
  fresh93('Trova Famiglio conosciuto anche con slot',chain95);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Trova Famiglio',exact=False).first.click();expect(living.get_by_text(re.compile('Rituale ·'))).to_be_visible();living.get_by_role('button',name='REGISTRA LANCIO COMPLETATO',exact=True).click();a=save93();assert a['slot_incantesimi'][0]['usati']==1,a
  print('PACT CHAIN FIND FAMILIAR ACTUAL NORMAL SLOT CAST AND RITUAL AVAILABLE',flush=True)
  tal95={**chain95,'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['talisman']},'short':False,'long':False}}
  if not any(r.get('name')=='Patto del Talismano' for r in catalog['featureInventory']):catalog['featureInventory'].append({'id':'fixture-v95-talisman','name':'Patto del Talismano','parent':'Warlock','level':3,'source':src})
  fresh93('Talismano smarrito e sostituito',tal95);p=T('warlock-pact-panel');p.get_by_label('Portatore').select_option('lost');expect(p.get_by_label('Portatore')).to_be_disabled();a=save93();assert a['privilegi_classe_gioco']['items']['warlock-talisman-wearer']==['lost'],a;p.get_by_label('Minuti effettivi del rituale di sostituzione').fill('60');p.get_by_role('button',name='RITUALE COMPLETATO · SOSTITUISCI').click();expect(p.get_by_label('Portatore')).to_have_value('away');p.get_by_label('Portatore').select_option('self');a=save93();assert a['privilegi_classe_gioco']['items']['warlock-talisman-wearer']==['self'],a
  print('TALISMAN LOST DISABLES WEARER AND ONE-HOUR REPLACEMENT SAVED',flush=True)
  # PHB pact weapon: exact physical source card, no extra +1 or duplicate.
  if not any(r['name']=='Warlock' for r in catalog['classes']):catalog['classes'].append({'name':'Warlock','source':src,'progression':[{'level':3,'label':'I Doni del Patto'}]})
  catalog['weapons']=[r for r in catalog.get('weapons',[]) if r['name'].casefold()!='spada lunga']+[{'id':'fixture-v96-sword','name':'Spada lunga','source':src,'category':'guerra_mischia','damageDice':'1d8','damageType':'tagliente','properties':'Versatile (1d10)'}]
  card96={'card_id':'fixture-v96-magic-sword','name':'Spada lunga','type':'item'}
  base96={'classe':'Warlock','sottoclasse':'L’Immondo','livello':5,'regolamento':'2014','for':14,'des':12,'cos':14,'int':10,'sag':10,'car':16,'punti_ferita':'40','pf_attuali':'40','classe_armatura':'13','dadi_vita':'5d8','bonus_competenza':'+3','velocita':'9 m','suppliche_conosciute':['improved-pact-weapon','thirsting-blade'],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['blade']},'short':False,'long':False},'equipaggiamento':[{'card_id':card96['card_id'],'nome':card96['name'],'reference_id':'fixture-v96-ref-sword'}],'equipaggiamento_attivo':{'main':card96}}
  fresh93('Vincolo reale del Patto della Lama',base96);p=T('warlock-pact-panel');v=T('pact-blade-binding');v.locator('summary').click();v.get_by_label('Arma magica effettivamente impugnata').select_option(card96['card_id']);expect(v.get_by_text('Forma verificata: Spada lunga.')).to_be_visible();v.get_by_label('Minuti effettivi del rituale di vincolo').fill('59');expect(v.get_by_role('button',name='RITUALE COMPLETATO · VINCOLA ARMA')).to_be_disabled();v.get_by_label('Minuti effettivi del rituale di vincolo').fill('60');v.get_by_role('button',name='RITUALE COMPLETATO · VINCOLA ARMA').click();expect(p.get_by_text('Arma del patto: Spada lunga · colpi magici · +2 al tiro e ai danni')).to_be_visible();a=save93();assert a['arma_patto_legata_gioco']['card']==card96 and a['equipaggiamento_attivo']['main']==card96 and a['equipaggiamento']==base96['equipaggiamento'],a
  combat=T('combat-attack-panel');combat.get_by_role('button',name=re.compile(r'^ATTACCA \(\d+\)$')).click();select=combat.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first;assert select.locator('option[value="fixture-v96-sword"]').count()==0;select.select_option('tf:pact:fixture-v96-sword');combat.get_by_label('Esito del tiro').select_option('hit');combat.get_by_role('button',name='REGISTRA ESITO').click();a=save93();hit=a['turno_gioco']['attacks'][0];assert hit['pactWeapon'] and hit['magicalAttack'] and hit['attackTotalModifier']==7 and hit['damageTotalModifier']==4,hit
  p.get_by_role('button',name='CONGEDA ARMA').click();expect(T('pact-blade-position')).to_contain_text('spazio extradimensionale');a=save93();assert a['arma_patto_gioco']['presence']=='gone' and not a['equipaggiamento_attivo'] and a['arma_patto_legata_gioco']['card']['card_id']==card96['card_id'],a
  T('turn-next-round').click();p.locator('label').filter(has_text=re.compile(r'^Mano')).locator('select').select_option('off');p.get_by_role('button',name='EVOCA ARMA · AZIONE').click();expect(T('pact-blade-position')).to_contain_text('Arma impugnata');a=save93();assert a['equipaggiamento_attivo']['off']==card96 and len(a['equipaggiamento'])==1 and a['turno_gioco']['action'],a
  p.get_by_label('Distanza effettiva dell’arma (m)').fill('1.5');p.get_by_role('button',name='REGISTRA ARMA LASCIATA').click();expect(T('pact-blade-position')).to_contain_text('Arma non impugnata: 1.5 m');p.get_by_role('button',name='REGISTRA ARMA RIPRESA NELLA MANO SCELTA').click();a=save93();assert a['equipaggiamento_attivo']['off']==card96,a
  p.get_by_label('Distanza effettiva dell’arma (m)').fill('2');p.get_by_role('button',name='REGISTRA ARMA LASCIATA').click();expect(T('pact-blade-position')).to_contain_text('10 round');
  for _ in range(9):T('turn-next-round').click()
  expect(T('pact-blade-position')).to_contain_text('1 round');T('turn-next-round').click();expect(T('pact-blade-position')).to_contain_text('spazio extradimensionale');a=save93();assert a['arma_patto_gioco']['presence']=='gone' and not a['equipaggiamento_attivo'],a
  if not v.evaluate('(e)=>e.open'):v.locator('summary').click()
  v.get_by_label('Minuti effettivi del rituale per sciogliere il vincolo').fill('60');v.get_by_role('button',name='RITUALE COMPLETATO · SCIOGLI VINCOLO').click();expect(v.get_by_text(re.compile('ricompare ai tuoi piedi'))).to_be_visible();a=save93();assert a['arma_patto_legata_gioco'] is None and a['arma_patto_evento_gioco']['atFeet'] and len(a['equipaggiamento'])==1,a
  print('PACT BLADE ACTUAL TRUSTED MAGIC CARD +2 NOT +3, NO DUPLICATE, DISMISS, RECALL, CONTINUOUS EXPIRY AND RELEASE SAVED',flush=True)
  # A single physical Talisman has an actual identified wearer; external effects do not spend the wrong action.
  if not any(r['name']=='Warlock' for r in catalog['classes']):catalog['classes'].append({'name':'Warlock','source':src,'progression':[{'level':3,'label':'I Doni del Patto'}]})
  if not any(r.get('name')=='Patto del Talismano' for r in catalog['featureInventory']):catalog['featureInventory'].append({'id':'fixture-v97-talisman','name':'Patto del Talismano','parent':'Warlock','level':3,'source':src})
  tal97={'classe':'Warlock','sottoclasse':'L’Immondo','livello':15,'regolamento':'2014','for':12,'des':14,'cos':14,'int':10,'sag':10,'car':18,'punti_ferita':'100','pf_attuali':'100','classe_armatura':'14','dadi_vita':'15d8','bonus_competenza':'+5','velocita':'9 m','suppliche_conosciute':['protection-talisman','bond-talisman','rebuke-talisman'],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['talisman']},'short':False,'long':False}}
  fresh93('Portatore effettivo del Talismano',tal97);p=T('warlock-pact-panel');p.get_by_label('Portatore',exact=False).select_option('other');h=T('talisman-holder');expect(h).to_contain_text('da registrare');w=T('warlock-invocation-actions');assert w.get_by_test_id('invocation-action-select').locator('option[value="bond"]').count()==0
  h.get_by_label('Nome della creatura che indossa il talismano').fill('Compagno fittizio');h.get_by_role('button',name='REGISTRA PORTATORE EFFETTIVO').click();expect(h).to_contain_text('Compagno fittizio');p.get_by_text('Registra la prova del portatore',exact=True).click();p.get_by_label('Totale della prova').fill('8');p.get_by_label('CD',exact=True).fill('10');p.get_by_label('Risultato del d4').fill('2');p.get_by_role('button',name='REGISTRA D4').click();a=save93();assert a['privilegi_classe_gioco']['items']['warlock-talisman-holder']==['Compagno fittizio'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:talisman')['usati']==1,a
  w.get_by_test_id('invocation-action-select').select_option('protection');expect(w).to_contain_text('Portatore effettivo: Compagno fittizio');w.get_by_label('Totale del tiro fallito').fill('8');w.get_by_label('CD',exact=True).fill('12');w.get_by_label('d4',exact=True).fill('4');w.get_by_test_id('invocation-action-apply').click();a=save93();assert a['suppliche_azioni_gioco']['last']['holder']=='Compagno fittizio' and next(r for r in a['risorse_gioco'] if r['id']=='tf:invocation-talisman-protection')['usati']==1,a
  w.get_by_test_id('invocation-action-select').select_option('rebuke');w.get_by_label('Nome della creatura').fill('Attaccante fittizio');w.get_by_label('Distanza dell’attaccante dal Warlock (m)').fill('9');w.get_by_role('checkbox',name='Attaccante visibile').check();w.get_by_role('checkbox',name='Il portatore è stato effettivamente colpito').check();w.get_by_label('Spinta in metri dal portatore (0–3)').fill('3');w.get_by_test_id('invocation-action-apply').click();a=save93();assert a['turno_gioco']['reaction'] and a['suppliche_azioni_gioco']['last']['holder']=='Compagno fittizio' and a['suppliche_azioni_gioco']['last']['damage']==5,a
  w.get_by_test_id('invocation-action-select').select_option('bond');w.get_by_label('Chi si teletrasporta').select_option('other');w.get_by_role('checkbox',name='Stesso piano').check();w.get_by_role('checkbox',name='Spazio libero più vicino all’altro').check();w.get_by_role('checkbox',name='Il portatore ha effettivamente usato la sua azione').check();w.get_by_test_id('invocation-action-apply').click();a=save93();assert not a['turno_gioco']['action'] and a['suppliche_azioni_gioco']['last']['direction']=='other' and a['suppliche_azioni_gioco']['last']['target']=='Compagno fittizio' and next(r for r in a['risorse_gioco'] if r['id']=='tf:invocation-talisman-bond')['usati']==1,a
  h.get_by_label('Nome della creatura che indossa il talismano').fill('Nuovo compagno');h.get_by_role('button',name='REGISTRA PORTATORE EFFETTIVO').click();a=save93();assert a['privilegi_classe_gioco']['items']['warlock-talisman-holder']==['Nuovo compagno'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:talisman')['usati']==1,a
  print('TALISMAN ACTUAL NAMED HOLDER, SHARED D4, PROTECTION, REAL HIT REACTION AND OTHER TRAVELER ACTION SAVED',flush=True)
  sending97={'id':'fixture-v97-sending','name':'Inviare','type':'spell','source':src,'attributes':{'livello':3,'tempo_lancio':'1 azione','durata':'1 round','gittata':'Illimitata'}}
  for key in ('baseSpells','spells','subclassSpells','baseSpellAccess','spellAccess'):
   if isinstance(catalog.get(key),list):catalog[key]=[r for r in catalog[key] if r.get('name')!='Inviare']
  catalog['baseSpells'].append(sending97);catalog['baseSpellAccess'].append({'name':'Inviare','spellLevel':3,'classes':['wizard'],'coreIndexed':True})
  tome97={**tal97,'livello':9,'dadi_vita':'9d8','bonus_competenza':'+4','suppliche_conosciute':['far-scribe'],'slot_incantesimi':[{'livello':5,'totale':2,'usati':0,'recupero':'breve','origine':'tf:pact'}],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['tome']},'short':False,'long':False}}
  fresh93('Scrittura Lontana tra piani',tome97);w=T('warlock-invocation-actions');w.get_by_test_id('invocation-action-select').select_option('scribe');w.get_by_label('Nome da iscrivere o cancellare').fill('Alleato fittizio');w.get_by_role('checkbox',name='Creatura consenziente, nome scritto con la sua azione').check();w.get_by_test_id('invocation-action-apply').click();
  def cast97(percent):
   T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Inviare',exact=False).first.click();i=T('invocation-cast');i.get_by_label('Nome nella pagina del Tomo').select_option('Alleato fittizio');i.get_by_label('Messaggio scritto nel Tomo (massimo 25 parole)').fill('Ci vediamo al ponte.');i.get_by_label('Piano effettivo del destinatario').select_option('different');i.get_by_label('D100 effettivo (1–5: messaggio non recapitato)').fill(str(percent));i.get_by_role('button',name=re.compile('LANCIA CON SCRITTURA LONTANA')).click();return save93()
  a=cast97(5);assert a['slot_incantesimi'][0]['usati']==0 and a['suppliche_azioni_gioco']['scribeMessages'][0]['delivery']=='failed',a;T('play-tab-combat').click();expect(T('far-scribe-page')).to_contain_text('messaggio non recapitato (d100 5)');assert w.get_by_test_id('invocation-action-select').locator('option[value="scribe-reply"]').count()==0
  T('turn-next-round').click();a=cast97(6);assert a['slot_incantesimi'][0]['usati']==0 and a['suppliche_azioni_gioco']['scribeMessages'][0]['delivery']=='delivered',a;T('play-tab-combat').click();w.get_by_test_id('invocation-action-select').select_option('scribe-reply');w.get_by_label('Messaggio effettivo').select_option('0');w.get_by_label('Risposta effettiva (massimo 25 parole)').fill('Arriviamo subito.');w.get_by_test_id('invocation-action-apply').click();expect(T('far-scribe-page')).to_contain_text('Arriviamo subito. (10 round)');a=save93();assert a['suppliche_azioni_gioco']['scribeMessages'][0]['percent']==6 and a['suppliche_azioni_gioco']['scribeMessages'][0]['remaining']==10,a
  print('FAR SCRIBE ACTUAL DIFFERENT PLANE D100 5 FAILURE, 6 DELIVERY AND PAGE REPLY SAVED',flush=True)
  ritual97={'id':'fixture-v97-ritual','name':'Comprensione dei Linguaggi','type':'spell','source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'1 ora','gittata':'Personale','rituale':True}}
  copy97={'id':'fixture-v97-copy','name':'Bocca Magica','type':'spell','source':src,'attributes':{'livello':2,'tempo_lancio':'1 minuto','durata':'Finché dissolto','gittata':'9 m','rituale':True}}
  for key in ('baseSpells','spells','subclassSpells','baseSpellAccess','spellAccess'):
   if isinstance(catalog.get(key),list):catalog[key]=[r for r in catalog[key] if r.get('name') not in ('Comprensione dei Linguaggi','Bocca Magica')]
  catalog['baseSpells'] += [ritual97,copy97];catalog['baseSpellAccess'] += [{'name':ritual97['name'],'spellLevel':1,'classes':['warlock'],'coreIndexed':True},{'name':copy97['name'],'spellLevel':2,'classes':['wizard'],'coreIndexed':True}]
  ancient97={**tome97,'livello':5,'bonus_competenza':'+3','dadi_vita':'5d8','suppliche_conosciute':['ancient-secrets'],'slot_incantesimi':[{'livello':3,'totale':2,'usati':0,'recupero':'breve','origine':'tf:pact'}],'incantesimi':[{'nome':ritual97['name'],'classe_incantatrice':'warlock','livello_incantesimo':1,'preparato':True,'reference_id':ritual97['id']}]}
  fresh93('Libro degli Antichi Segreti',ancient97);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Comprensione dei Linguaggi',exact=False).first.click();expect(living.get_by_text(re.compile('Rituale · .* nessuno slot'))).to_be_visible();living.get_by_role('button',name='REGISTRA RITUALE COMPLETATO').click();a=save93();assert a['slot_incantesimi'][0]['usati']==0,a
  living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('checkbox',name='Solo incantesimi nella scheda').uncheck();living.get_by_label('Cerca incantesimi').fill('Bocca Magica');living.get_by_role('button',name='Bocca Magica',exact=False).first.click();living.get_by_text('Copia un rituale',exact=True).click();living.get_by_role('checkbox',name='Testo rituale effettivamente trovato e disponibile').check();living.get_by_label('Ore effettive di trascrizione').fill('3');living.get_by_label('Mo effettive di inchiostri rari consumati').fill('100');expect(living.get_by_role('button',name='REGISTRA COPIA COMPLETATA',exact=True)).to_be_disabled();living.get_by_label('Ore effettive di trascrizione').fill('4');living.get_by_label('Mo effettive di inchiostri rari consumati').fill('99');expect(living.get_by_role('button',name='REGISTRA COPIA COMPLETATA',exact=True)).to_be_disabled();living.get_by_label('Mo effettive di inchiostri rari consumati').fill('100');living.get_by_role('button',name='REGISTRA COPIA COMPLETATA',exact=True).click();a=save93();copied=next(r for r in a['incantesimi'] if r['nome']=='Bocca Magica');assert copied['origine_pattoo']=='ritual-copy' and copied['copia_rituale']=={'ore':4,'mo':100},a
  print('ANCIENT SECRETS KNOWN WARLOCK RITUAL NO SLOT AND VERIFIED COPY TIME/COST SAVED',flush=True)
  # Improved Pact Weapon is a focus only when held and used as a Warlock source.
  focus97={'id':'fixture-v97-focus','name':'Incantesimo focus fittizio','type':'spell','source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'Istantanea','gittata':'Personale','casting_components_verified':{'verbal':True,'somatic':True,'material':True,'materialExempt':True}}}
  catalog['baseSpells'].append(focus97);catalog['baseSpellAccess'].append({'name':focus97['name'],'spellLevel':1,'classes':['warlock'],'coreIndexed':True})
  catalog['weapons']=[r for r in catalog.get('weapons',[]) if r['name'].casefold()!='spada lunga']+[{'id':'fixture-v97-focus-sword','name':'Spada lunga','source':src,'category':'guerra_mischia','damageDice':'1d8','damageType':'tagliente','properties':'Versatile (1d10)'}]
  blade97={**ancient97,'suppliche_conosciute':['improved-pact-weapon'],'incantesimi':[{'nome':focus97['name'],'classe_incantatrice':'warlock','livello_incantesimo':1,'preparato':True,'reference_id':focus97['id']}],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'warlock-pact':['blade']},'short':False,'long':False}}
  fresh93('Arma del Patto come focus',blade97);p=T('warlock-pact-panel');p.get_by_label('Forma dell’arma').select_option('fixture-v97-focus-sword');p.get_by_role('button',name='EVOCA ARMA · AZIONE').click();T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Incantesimo focus fittizio',exact=False).first.click();f=T('pact-blade-focus');expect(f).to_contain_text('Spada lunga');f.get_by_role('checkbox',name='Lancia come Warlock con l’arma impugnata quale focus').check();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();assert a['turno_gioco']['lastPactFocus']['weapon']=='Spada lunga' and a['turno_gioco']['lastPactFocus']['caster']=='warlock' and a['slot_incantesimi'][0]['usati']==1,a
  print('IMPROVED PACT WEAPON ACTUALLY HELD AS WARLOCK MATERIAL FOCUS SAVED',flush=True)
  # A bound item supplies the focus only from its actual live reference.
  card97={'card_id':'fixture-v96-magic-sword','name':'Spada lunga','type':'item'}
  bound97={**blade97,'equipaggiamento':[{'card_id':card97['card_id'],'nome':card97['name'],'reference_id':'fixture-v96-ref-sword'}],'equipaggiamento_attivo':{'main':card97}}
  fresh93('Focus da arma magica vincolata',bound97);p=T('warlock-pact-panel');v=T('pact-blade-binding');v.locator('summary').click();v.get_by_label('Arma magica effettivamente impugnata').select_option(card97['card_id']);expect(v.get_by_text('Forma verificata: Spada lunga.')).to_be_visible();v.get_by_label('Minuti effettivi del rituale di vincolo').fill('60');v.get_by_role('button',name='RITUALE COMPLETATO · VINCOLA ARMA').click()
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Incantesimo focus fittizio',exact=False).first.click();f=T('pact-blade-focus');expect(f).to_contain_text('Spada lunga');f.get_by_role('checkbox',name='Lancia come Warlock con l’arma impugnata quale focus').check();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();assert a['turno_gioco']['lastPactFocus']['weapon']=='Spada lunga' and a['arma_patto_legata_gioco']['card']==card97 and a['slot_incantesimi'][0]['usati']==1,a
  print('BOUND MAGIC CARD ACTUAL VERIFIED EQUIPMENT FOCUS SAVED',flush=True)
  # PHB p.54: only the actual Bard class level determines Inspiration and Song dice.
  if not any(r['name']=='Bardo' for r in catalog['classes']):catalog['classes'].append({'name':'Bardo','source':src,'progression':[{'level':2,'label':'Factotum'},{'level':9,'label':'Canto di Riposo'}]})
  if not any(r['name']=='Guerriero' for r in catalog['classes']):catalog['classes'].append({'name':'Guerriero','source':src,'progression':[]})
  b98={'classe':'Bardo','sottoclasse':'Collegio della Sapienza','livello':17,'livelli_classi':[{'classe':'Bardo','livello':9,'sottoclasse':'Collegio della Sapienza'},{'classe':'Guerriero','livello':8,'sottoclasse':'Campione'}],'regolamento':'2014','for':14,'des':14,'cos':14,'int':10,'sag':10,'car':16,'punti_ferita':'100','pf_attuali':'20','classe_armatura':'14','dadi_vita':'9d8 + 8d10','bonus_competenza':'+6','velocita':'9 m','competenze':['Arcano','Inganno','Persuasione','Percezione']}
  fresh93('Bardo 9 / Guerriero 8 · Canto e Fonte',b98)
  page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('ability');page.locator('label').filter(has_text=re.compile(r'^Caratteristica')).locator('select').first.select_option('int');page.get_by_label('Risultato naturale del d20',exact=True).fill('10');expect(T('check-result')).to_contain_text('Factotum');expect(T('check-result')).to_contain_text('13')
  bard=T('bard-inspiration');bard.get_by_text('Concedi d8 a un’altra creatura per 10 minuti',exact=True).click();bard.get_by_label('Destinatario',exact=True).fill('Alleato del Bardo');bard.get_by_label('Distanza (m)',exact=True).fill('18')
  for label in ('Può sentirmi','Creatura diversa da me','Non possiede già un dado di Ispirazione'):bard.get_by_role('checkbox',name=label).check()
  bard.get_by_role('button',name='CONCEDI ISPIRAZIONE').click();a=save93();assert a['ispirazione_bardica_gioco']['grants'][0]['die']==8 and next(r for r in a['risorse_gioco'] if r['id']=='tf:inspiration')['usati']==1,a
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click();page.get_by_label('Risultato d8',exact=True).fill('3');page.get_by_role('button',name='SPENDI DADO VITA').click()
  q=T('bard-song-rest-self');expect(q).to_be_visible();q.get_by_label('Canto di Riposo · risultato d8',exact=True).fill('8');q.get_by_role('button',name='REGISTRA CANTO PERSONALE').click()
  a=save93();assert str(a['pf_attuali'])=='33' and a['dadi_vita_spesi']=={'bard':1} and a['canto_riposo_usato'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:inspiration')['usati']==0,a;expect(q).to_have_count(0)
  p=T('bard-song-rest-allies');p.locator('summary').click();p.get_by_label('Nome creatura amica').fill('Compagno effettivo');p.get_by_label('Risultato effettivo d8').fill('7');expect(p.get_by_role('button',name='REGISTRA CURA DEL CANTO')).to_be_disabled()
  for label in ('Ha sentito l’esibizione','Ha speso almeno un Dado Vita durante il riposo','Ha recuperato PF spendendo i Dadi Vita'):p.get_by_role('checkbox',name=label).check()
  p.get_by_role('button',name='REGISTRA CURA DEL CANTO').click();expect(p).to_contain_text('Compagno effettivo · +7 PF (d8)');a=save93();assert a['canto_riposo_gioco']['allies']==[{'name':'Compagno effettivo','die':8,'heal':7}] and str(a['pf_attuali'])=='33',a
  T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click();a=save93();assert not a['canto_riposo_usato'] and not a['canto_riposo_gioco']['allies'] and not a['canto_riposo_gioco']['selfEligible'],a
  print('BARD CLASS LEVEL D8, FACTOTUM AND FONT, OWN AND ACTUAL ALLY SONG OF REST SAVED',flush=True)
  fresh93('Controfascino del Bardo',b98);T('class-use-countercharm').click();p=T('bard-countercharm-ally');p.locator('summary').click();p.get_by_label('Nome della creatura amica').fill('Alleato del Bardo');p.get_by_label('Distanza effettiva (m)').fill('9.1');p.get_by_role('checkbox',name='Creatura amica',exact=True).check();p.get_by_role('checkbox',name='Sente l’esibizione').check();p.get_by_label('TS contro').select_option('fear');p.get_by_label('Primo d20 effettivo').fill('3');p.get_by_label('Secondo d20 effettivo').fill('16');p.get_by_label('Modificatore al TS della creatura').fill('2');p.get_by_label('CD effettiva').fill('15');expect(p.get_by_role('button',name='REGISTRA TS DEL CONTROFASCINO')).to_be_disabled();p.get_by_label('Distanza effettiva (m)').fill('9');p.get_by_role('button',name='REGISTRA TS DEL CONTROFASCINO').click()
  a=save93();assert a['controfascino_gioco']['last']['total']==18 and a['controfascino_gioco']['last']['success'] and a['turno_gioco']['action'],a
  T('turn-next-round').click();expect(p).to_be_visible();T('turn-next-round').click();expect(p).to_have_count(0);a=save93();assert 'countercharm' not in a['privilegi_classe_gioco']['active'],a
  print('COUNTERCHARM ACTUAL ALLIED SAVE, RANGE, ADVANTAGE AND EXPIRY SAVED',flush=True)
  # PHB 2014 and official Sage Advice: Furfante Fast Hands uses the real mundane kit with bonus.
  if not any(r['name']=='Ladro' for r in catalog['classes']):catalog['classes'].append({'name':'Ladro','source':src,'progression':[]})
  if not any(r['name']=='Guerriero' for r in catalog['classes']):catalog['classes'].append({'name':'Guerriero','source':src,'progression':[]})
  h99={'classe':'Ladro','sottoclasse':'Furfante','livello':7,'livelli_classi':[{'classe':'Ladro','livello':3,'sottoclasse':'Furfante'},{'classe':'Guerriero','livello':4,'sottoclasse':'Campione'}],'regolamento':'2014','for':14,'des':16,'cos':14,'int':10,'sag':10,'car':10,'punti_ferita':'40','pf_attuali':'18','classe_armatura':'14','dadi_vita':'3d8 + 4d10','bonus_competenza':'+3','velocita':'9 m','talenti':['Guaritore']}
  fresh93('Guaritore · Ladro Furfante / Guerriero',h99);p=T('healer-feat');p.get_by_text('Registra le borse fisicamente disponibili',exact=True).click();p.get_by_label('Utilizzi effettivi rimasti').fill('10');p.get_by_role('button',name='REGISTRA BORSE').click();p.get_by_label('Uso della borsa').select_option('bonus');p.get_by_label('Risultato effettivo del d6').fill('5');p.get_by_role('button',name='USA BORSA').click()
  a=save93();assert str(a['pf_attuali'])=='34' and a['turno_gioco']['bonus'] and not a['turno_gioco']['action'] and a['guaritore_gioco']['charges']==9 and a['guaritore_gioco']['last']['channel']=='bonus',a
  expect(p.get_by_label('Uso della borsa')).to_have_value('action');p.get_by_label('Intervento').select_option('stabilize');p.get_by_label('Bersaglio').select_option('other');p.get_by_label('Nome della creatura').fill('Alleato morente');p.get_by_label('Distanza (m)').fill('1.5');p.get_by_role('checkbox',name='Creatura morente a 0 PF').check();p.get_by_role('button',name='USA BORSA').click()
  a=save93();assert a['turno_gioco']['action'] and a['turno_gioco']['bonus'] and a['guaritore_gioco']['charges']==8 and a['guaritore_gioco']['last']['amount']==1 and a['guaritore_gioco']['last']['channel']=='action' and str(a['pf_attuali'])=='34',a;expect(p.get_by_role('button',name='USA BORSA')).to_be_disabled()
  print('HEALER THIEF REAL KIT BONUS ACTION, ORDINARY ACTION AND SHARED CHARGES SAVED',flush=True)
  # Same real class lists, class-specific optional consent, and printed
  # homonymous 5th/7th tier Celestial spells; spell cards are synthetic.
  for cls in ('Bardo','Chierico'):
   if not any(r['name']==cls for r in catalog['classes']):catalog['classes'].append({'name':cls,'source':src,'progression':[]})
  optional99={'id':'fixture-v99-command','name':'Comando','type':'spell','source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'1 round','concentrazione':False,'scuola':'Ammaliamento','gittata':'18 m'}}
  cinque99={'id':'fixture-v99-celestial-5','name':'Evoca Celestiale','type':'spell','source':src,'attributes':{'livello':5,'tempo_lancio':'1 azione','durata':'1 ora','concentrazione':True,'scuola':'Evocazione','gittata':'18 m'}}
  sette99={'id':'fixture-v99-celestial-7','name':'Evoca Celestiale','type':'spell','source':src,'attributes':{'livello':7,'tempo_lancio':'1 minuto','durata':'1 ora','concentrazione':True,'scuola':'Evocazione','gittata':'27 m'}}
  for k in ('baseSpells','spells','subclassSpells','baseSpellAccess','spellAccess','invocationSpells'):
   if isinstance(catalog.get(k),list):catalog[k]=[r for r in catalog[k] if r.get('name') not in ('Comando','Evoca Celestiale')]
  catalog['baseSpells'] += [optional99,cinque99,sette99]
  catalog['baseSpellAccess'] += [{'name':'Comando','spellLevel':1,'classes':['cleric','paladin'],'optionalClasses':['bard'],'coreIndexed':True,'optionalIndexed':True},{'name':'Evoca Celestiale','spellLevel':5,'classes':[],'optionalClasses':['cleric','paladin'],'coreIndexed':False,'optionalIndexed':True},{'name':'Evoca Celestiale','spellLevel':7,'classes':['cleric'],'coreIndexed':True}]
  slots99=[{'livello':i+1,'totale':n,'usati':0,'recupero':'lungo'} for i,n in enumerate([4,3,3,3,2,1,1,1,1])]
  c99={'classe':'Bardo','sottoclasse':'Collegio della Sapienza','livello':17,'livelli_classi':[{'classe':'Bardo','livello':8,'sottoclasse':'Collegio della Sapienza'},{'classe':'Chierico','livello':9,'sottoclasse':'Dominio della Vita'}],'regolamento':'2014','for':14,'des':14,'cos':14,'int':10,'sag':18,'car':16,'punti_ferita':'100','pf_attuali':'100','classe_armatura':'14','dadi_vita':'8d8 + 9d8','bonus_competenza':'+6','velocita':'9 m','slot_incantesimi':slots99,'incantesimi':[{'nome':'Comando','livello_incantesimo':1,'classe_incantatrice':'bard','reference_id':optional99['id'],'preparato':True},'Evoca Celestiale']}
  fresh93('Liste opzionali Bardo/Chierico e due Evoca Celestiale',c99);T('play-tab-spells').click();living=T('living-cards');p=T('tasha-optional-lists');p.locator('summary').click();p.get_by_role('checkbox',name='Lista del Chierico').check();expect(p.get_by_role('checkbox',name='Lista del Bardo')).not_to_be_checked()
  living.get_by_label('Cerca incantesimi').fill('Comando');living.get_by_role('button',name='Comando',exact=False).first.click();expect(living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True)).to_be_disabled()
  living.get_by_role('button',name='TORNA AL GRIMORIO').click();p=T('tasha-optional-lists');
  if not p.evaluate('(e)=>e.open'):p.locator('summary').click()
  p.get_by_role('checkbox',name='Lista del Bardo').check();living.get_by_label('Cerca incantesimi').fill('Comando');living.get_by_role('button',name='Comando',exact=False).first.click();expect(living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True)).to_be_enabled();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  a=save93();assert a['privilegi_classe_gioco']['items']['optional-spell-lists']==['tasha:bard','tasha:cleric'] and a['slot_incantesimi'][0]['usati']==1,a
  T('turn-next-round').click();living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_label('Cerca incantesimi').fill('Evoca Celestiale')
  expect(living.get_by_role('button',name=re.compile('Evoca Celestiale.*Livello 7'))).to_have_count(0);living.get_by_role('button',name=re.compile('Evoca Celestiale.*Livello 5')).click()
  expect(living.get_by_text(re.compile('Incantesimo storico con più livelli omonimi'))).to_be_visible();living.get_by_role('button',name='ASSOCIA LIVELLO ESATTO',exact=True).click()
  a=save93();ev=[r for r in a['incantesimi'] if (r if isinstance(r,str) else r.get('nome'))=='Evoca Celestiale'];assert len(ev)==1 and ev[0]['livello_incantesimo']==5 and ev[0]['classe_incantatrice']=='cleric' and ev[0].get('card_id')==cinque99['id'],a
  print('SEPARATE TASHA CLASS LISTS, WRONG CLASS BLOCK, TRUE TIER 5 VS 7 AND LEGACY ATTRIBUTION SAVED',flush=True)
  # Level-up spell replacement is class-scoped and uses the class tier,
  # not the multiclass slot progression. Persist and reopen the same sheet.
  for cls100 in ('Bardo','Chierico'):
   if not any(r['name']==cls100 for r in catalog['classes']):catalog['classes'].append({'name':cls100,'source':src,'progression':[]})
  def card100(id,name,level):return {'id':id,'name':name,'type':'spell','source':src,'attributes':{'livello':level,'tempo_lancio':'1 azione','durata':'Istantanea','scuola':'Ammaliamento'}}
  old100=card100('fixture-v100-charm','Charme su Persone',1);new100=card100('fixture-v100-heroism','Eroismo',1);cleric100=card100('fixture-v100-bless','Benedizione',1);higher100=card100('fixture-v100-shatter','Frantumare',2);extra100=card100('fixture-v101-thunder','Onda Tonante',1)
  names100=[r['name'] for r in (old100,new100,cleric100,higher100,extra100)]
  for k in ('baseSpells','spells','subclassSpells','baseSpellAccess','spellAccess','invocationSpells'):
   if isinstance(catalog.get(k),list):catalog[k]=[r for r in catalog[k] if r.get('name') not in names100]
  catalog['baseSpells'] += [old100,new100,cleric100,higher100,extra100]
  catalog['baseSpellAccess'] += [{'name':r['name'],'spellLevel':r['attributes']['livello'],'classes':['cleric'] if r is cleric100 else ['bard'],'coreIndexed':True} for r in (old100,new100,cleric100,higher100,extra100)]
  c100={'classe':'Bardo','sottoclasse':'','livello':8,'livelli_classi':[{'classe':'Bardo','livello':1,'sottoclasse':''},{'classe':'Chierico','livello':7,'sottoclasse':'Dominio della Vita'}],'regolamento':'2014','for':14,'des':14,'cos':14,'int':10,'sag':18,'car':16,'punti_ferita':'53','pf_attuali':'45','classe_armatura':'14','dadi_vita':'1d8 + 7d8','bonus_competenza':'+3','velocita':'9 m','slot_incantesimi':[{'livello':i+1,'totale':n,'usati':0,'recupero':'lungo'} for i,n in enumerate([4,3,3,2])],'incantesimi':[{'nome':old100['name'],'classe_incantatrice':'bard','livello_incantesimo':1,'card_id':old100['id']},{'nome':cleric100['name'],'classe_incantatrice':'cleric','livello_incantesimo':1,'card_id':cleric100['id']}]}
  fresh93('Sostituzione incantesimi Bardo 1 / Chierico 7',c100);T('open-level-up').click();T('multiclass-level-choice').select_option('Bardo');p=T('known-spell-advance');p.locator('summary').click();assert p.get_by_label('Incantesimo da sostituire').locator('option').count()==2
  p.get_by_label('Incantesimo da sostituire').select_option('0');expect(T('review-multi-level')).to_be_disabled();options100=p.get_by_label('Nuovo incantesimo conosciuto').locator('option').all_text_contents();assert any('Eroismo' in x for x in options100) and not any('Frantumare' in x or 'Benedizione' in x for x in options100),options100
  p.get_by_label('Nuovo incantesimo conosciuto').select_option(new100['id']);m=T('level-spell-choices');m.locator('summary').click();g=T('level-spell-grant-known');o=g.get_by_label('Nuovi incantesimi conosciuti').locator('option').all_text_contents();assert any('Onda Tonante' in x for x in o) and not any('Frantumare' in x or 'Benedizione' in x or 'Eroismo' in x for x in o),o;g.get_by_label('Nuovi incantesimi conosciuti').select_option(extra100['id']);g.get_by_role('button',name='AGGIUNGI SCELTA').click();expect(g).to_contain_text('1/1');T('review-multi-level').click();expect(T('multiclass-level-up')).to_contain_text('Nuove scelte di magia: Onda Tonante');expect(T('multiclass-level-up')).to_contain_text('Incantesimo conosciuto sostituito: Charme su Persone → Eroismo')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  assert saved.value.ok;a=card['attributes'];assert a['livelli_classi'][0]['livello']==2 and a['livelli_classi'][1]['livello']==7 and a['incantesimi'][0]['nome']=='Eroismo' and a['incantesimi'][0]['classe_incantatrice']=='bard' and a['incantesimi'][1]==c100['incantesimi'][1] and a['incantesimi'][2]['nome']=='Onda Tonante' and a['incantesimi'][2]['classe_incantatrice']=='bard',a
  page.reload();T('character-sheet').wait_for();T('play-tab-spells').click();living=T('living-cards');living.get_by_label('Cerca incantesimi').fill('Eroismo');expect(living.get_by_role('button',name='Eroismo',exact=False).first).to_be_visible();living.get_by_label('Cerca incantesimi').fill('Onda Tonante');expect(living.get_by_role('button',name='Onda Tonante',exact=False).first).to_be_visible();print('BARD CLASS LEVEL REPLACEMENT AND ONE NEW SPELL SAVED, CLERIC AND SHARED TIERS PRESERVED, REOPENED',flush=True)
  # A single-class wizard's level-up chooses a free spellbook addition,
  # without marking it as prepared or consuming any slot.
  w101=card100('fixture-v101-wizard-mirror','Immagine Speculare',2);w101['attributes']['scuola']='Illusione'
  for k in ('baseSpells','spells','subclassSpells','baseSpellAccess','spellAccess','invocationSpells'):
   if isinstance(catalog.get(k),list):catalog[k]=[r for r in catalog[k] if r.get('name') not in ('Immagine Speculare',)]
  catalog['baseSpells'].append(w101);catalog['baseSpellAccess'].append({'name':w101['name'],'spellLevel':2,'classes':['wizard'],'coreIndexed':True})
  wizard101={'classe':'Mago','sottoclasse':'Scuola di Invocazione','livello':2,'regolamento':'2014','for':10,'des':14,'cos':14,'int':16,'sag':10,'car':10,'punti_ferita':'14','pf_attuali':'14','classe_armatura':'12','dadi_vita':'2d6','bonus_competenza':'+2','velocita':'9 m','slot_incantesimi':[{'livello':1,'totale':3,'usati':1,'recupero':'lungo'}],'incantesimi':[]}
  fresh93('Mago livello 2, nuove scelte libro',wizard101);T('open-level-up').click();T('level-up-hp-mode').select_option('fixed');m=T('level-spell-choices');m.locator('summary').click();g=T('level-spell-grant-book');expect(g).to_contain_text('0/2');g.get_by_label('Nuovi incantesimi nel libro (non preparati)').select_option(w101['id']);g.get_by_role('button',name='AGGIUNGI SCELTA').click();expect(g).to_contain_text('1/2');T('review-level-up').click();expect(T('character-level-up')).to_contain_text('Immagine Speculare')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-level-up').click()
  assert saved.value.ok;a=card['attributes'];assert str(a['livello'])=='3' and a['incantesimi'][0]['nome']=='Immagine Speculare' and a['incantesimi'][0]['origine_libro']=='livello' and a['incantesimi'][0]['classe_incantatrice']=='wizard' and a['incantesimi'][0]['preparato'] is False and a['slot_incantesimi'][0]['usati']==1,a
  print('SINGLE WIZARD CLASS LEVEL 3 FREE BOOK CHOICE SAVED, UNPREPARED AND EXISTING SLOT EXPENDITURE PRESERVED',flush=True)
  # The Paladin class, not total level, grants Improved Divine Smite and aura.
  for cls102 in ('Paladino','Guerriero'):
   if not any(r['name']==cls102 for r in catalog['classes']):catalog['classes'].append({'name':cls102,'source':src,'progression':[{'level':5,'label':'Attacco Extra'}]})
  sword102={'id':'fixture-v102-paladin-sword','name':'Spada lunga','source':src,'category':'guerra_mischia','damageDice':'1d8','damageType':'tagliente','properties':'Versatile (1d10)','finesse':False,'thrown':False,'twoHanded':False}
  catalog['weapons']=[r for r in catalog['weapons'] if r.get('name','').lower()!='spada lunga']+[sword102]
  p102={'classe':'Paladino','sottoclasse':'Giuramento di Devozione','livello':13,'livelli_classi':[{'classe':'Paladino','livello':11,'sottoclasse':'Giuramento di Devozione'},{'classe':'Guerriero','livello':2,'sottoclasse':''}],'regolamento':'2014','for':16,'des':14,'cos':14,'int':10,'sag':14,'car':18,'punti_ferita':'95','pf_attuali':'85','classe_armatura':'16','dadi_vita':'11d10 + 2d10','bonus_competenza':'+5','velocita':'9 m','equipaggiamento':['Spada lunga'],'slot_incantesimi':[{'livello':i+1,'totale':n,'usati':0,'recupero':'lungo'} for i,n in enumerate([4,3,3])]}
  fresh93('Paladino 11 / Guerriero 2 · Punizione Migliorata e Aura',p102);atk=T('combat-attack-panel');T('play-attack').click();atk.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option(sword102['id']);atk.get_by_label('Esito del tiro').select_option('critical');v=T('improved-divine-smite');v.locator('summary').click();expect(v).to_contain_text('2d8 radioso');v.get_by_label('d8 Punizione Migliorata · 1').fill('4');expect(atk.get_by_role('button',name='REGISTRA ESITO')).to_be_disabled();v.get_by_label('d8 Punizione Migliorata · 2').fill('7');atk.get_by_role('button',name='REGISTRA ESITO').click();expect(atk).to_contain_text('Punizione Migliorata: 11 radioso');a=save93();assert a['turno_gioco']['attacks'][0]['improvedSmite']['total']==11 and a['slot_incantesimi']==p102['slot_incantesimi'],a
  au=T('paladin-aura');au.locator('summary').click();au.get_by_label('Creatura amica dell’aura').fill('Alleato dimostrativo');au.get_by_label('Distanza effettiva (m)').fill('3.1');au.get_by_role('checkbox',name='Creatura effettivamente amica').check();au.get_by_label('Tipo di tiro salvezza').select_option('fear');expect(au.get_by_role('button',name='REGISTRA ESITO DELL’AURA')).to_be_disabled();au.get_by_label('Distanza effettiva (m)').fill('3');expect(T('paladin-aura-preview')).to_contain_text('Immunità alla paura');au.get_by_role('button',name='REGISTRA ESITO DELL’AURA').click();a=save93();assert a['aura_paladino_gioco']['last']['immune'] and a['aura_paladino_gioco']['last']['range']==3 and a['turno_gioco']['action'] and not a['turno_gioco']['reaction'],a
  au=T('paladin-aura');
  if not au.evaluate('(e)=>e.open'):au.locator('summary').click()
  au.get_by_label('Creatura amica dell’aura').fill('Alleato dimostrativo');au.get_by_label('Distanza effettiva (m)').fill('3');au.get_by_role('checkbox',name='Creatura effettivamente amica').check();au.get_by_label('Tipo di tiro salvezza').select_option('other');au.get_by_label('Primo d20 effettivo').fill('8');au.get_by_label('Modificatore TS senza aura').fill('3');au.get_by_label('Bonus di altra Aura di Protezione (non cumulabile)').fill('5');au.get_by_label('CD effettiva').fill('16');expect(T('paladin-aura-preview')).to_contain_text('TS 16');au.get_by_role('button',name='REGISTRA ESITO DELL’AURA').click();a=save93();assert a['aura_paladino_gioco']['last']['total']==16 and a['aura_paladino_gioco']['last']['bonus']==5 and a['aura_paladino_gioco']['last']['ownBonus']==4 and not a['turno_gioco']['reaction'],a
  au=T('paladin-aura');
  if not au.evaluate('(e)=>e.open'):au.locator('summary').click()
  au.get_by_label('Creatura amica dell’aura').fill('Alleato dimostrativo');au.get_by_label('Distanza effettiva (m)').fill('3');au.get_by_role('checkbox',name='Creatura effettivamente amica').check();au.get_by_label('Tipo di tiro salvezza').select_option('charm');expect(T('paladin-aura-preview')).to_contain_text('Immunità al fascino');au.get_by_role('button',name='REGISTRA ESITO DELL’AURA').click();a=save93();assert a['aura_paladino_gioco']['last']['immune'] and a['aura_paladino_gioco']['last']['against']=='charm',a
  print('PALADIN CLASS LEVEL AUTOMATIC CRITICAL IMPROVED SMITE, ALLY AURA RANGE, FEAR/CHARM IMMUNITY AND NONSTACKING SAVE SAVED',flush=True)
  # Blindsense reveals location, not sight, at the Rogue's own level 14.
  dagger103={'id':'fixture-v103-rogue-dagger','name':'Pugnale','source':src,'category':'semplice_mischia','damageDice':'1d4','damageType':'perforante','properties':'Accurata, Lancio','finesse':True,'thrown':True,'twoHanded':False}
  catalog['weapons']=[r for r in catalog['weapons'] if r.get('name','').lower()!='pugnale']+[dagger103]
  r103={'classe':'Ladro','sottoclasse':'Furfante','livello':16,'livelli_classi':[{'classe':'Ladro','livello':14,'sottoclasse':'Furfante'},{'classe':'Guerriero','livello':2,'sottoclasse':''}],'regolamento':'2014','for':14,'des':18,'cos':14,'int':12,'sag':14,'car':10,'punti_ferita':'95','pf_attuali':'85','classe_armatura':'15','dadi_vita':'14d8 + 2d10','bonus_competenza':'+5','velocita':'9 m','equipaggiamento':['Pugnale']}
  fresh93('Ladro 14 / Guerriero 2 · Percezione Cieca',r103);p=T('rogue-blindsense');p.locator('summary').click();p.get_by_label('Creatura effettiva').fill('Creatura fittizia');p.get_by_label('Distanza effettiva (m)').fill('3.1');p.get_by_role('checkbox',name='Creatura nascosta').check();expect(T('rogue-blindsense-preview')).to_contain_text('non rivela');p.get_by_label('Distanza effettiva (m)').fill('3');expect(T('rogue-blindsense-preview')).to_contain_text('non la vedi');p.get_by_role('button',name='REGISTRA PERCEZIONE').click();a=save93();assert a['percezione_cieca_gioco']['last']['located'] and a['percezione_cieca_gioco']['last']['distance']==3 and not a.get('turno_gioco',{}).get('action',False),a
  atk=T('combat-attack-panel');T('play-attack').click();atk.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option(dagger103['id']);atk.get_by_role('checkbox',name='Non riesco a vedere il bersaglio').check();atk.get_by_label('Esito del tiro').select_option('hit');atk.get_by_role('button',name='REGISTRA ESITO').click();a=save93();assert a['turno_gioco']['attacks'][0]['roll']=='disadvantage' and a['percezione_cieca_gioco']['last']['located'],a
  print('ROGUE 14 BLINDSENSE EXACT RANGE LOCATION SAVED WITHOUT SIGHT OR REMOVING DISADVANTAGE',flush=True)
  # The existing one-action, two-turn Divine Sense now has real detection
  # and never shows the identity of a creature or charges a second use.
  fresh93('Paladino · Percezione del Divino con copertura',p102);T('class-use-divine-sense').click();d=T('divine-sense-detection');d.locator('summary').click();d.get_by_label('Tipo effettivo').select_option('undead');d.get_by_label('Distanza effettiva (m)').fill('18');d.get_by_role('checkbox',name='Creatura dietro copertura totale').check();expect(T('divine-sense-preview')).to_contain_text('Nessuna presenza');d.get_by_role('checkbox',name='Creatura dietro copertura totale').uncheck();d.get_by_label('Posizione della creatura').fill('Dietro il ponte');expect(T('divine-sense-preview')).to_contain_text('Non morto · Dietro il ponte');d.get_by_role('button',name='REGISTRA PERCEZIONE DIVINA').click();a=save93();assert a['percezione_divina_gioco']['last']['kind']=='undead' and a['percezione_divina_gioco']['last']['position']=='Dietro il ponte' and a['turno_gioco']['action'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:divine-sense')['usati']==1,a
  T('turn-next-round').click();expect(T('divine-sense-detection')).to_be_visible();T('turn-next-round').click();expect(T('divine-sense-detection')).to_have_count(0);a=save93();assert 'divine-sense' not in a['privilegi_classe_gioco']['active'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:divine-sense')['usati']==1,a
  print('PALADIN DIVINE SENSE ACTUAL RADIUS, TOTAL COVER, TYPE WITHOUT IDENTITY AND TWO-TURN EXPIRY SAVED',flush=True)
  # Real mobile viewport checks against the isolated application, no database writes.
  for cls in ('Ladro','Guerriero','Chierico'):
   if not any(r['name']==cls for r in catalog['classes']):catalog['classes'].append({'name':cls,'source':src,'progression':[{'level':2,'label':'Azione Scaltra'}]})
  dagger={'id':'fixture-v105-dagger','name':'Pugnale','source':src,'category':'semplice_mischia','damageDice':'1d4','damageType':'perforante','properties':'Accurata, Lancio','finesse':True,'thrown':True,'twoHanded':False}
  catalog['weapons']=[r for r in catalog['weapons'] if r.get('name','').lower()!='pugnale']+[dagger]
  base={'classe':'Ladro','sottoclasse':'Furfante','livello':20,'regolamento':'2014','for':14,'des':18,'cos':14,'int':12,'sag':14,'car':10,'punti_ferita':'100','pf_attuali':'85','classe_armatura':'15','dadi_vita':'20d8','bonus_competenza':'+6','velocita':'9 m','equipaggiamento':['Pugnale'],'competenze':['Furtività']}
  fresh93('Ladro 20 · Colpo di Fortuna',base);atk=T('combat-attack-panel');T('play-attack').click();atk.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option(dagger['id']);atk.get_by_label('Esito del tiro').select_option('miss');stroke=T('stroke-luck-attack');stroke.get_by_role('checkbox',name=re.compile('Colpo di Fortuna')).check();expect(atk.get_by_role('button',name='REGISTRA ESITO')).to_be_disabled();stroke.get_by_role('checkbox',name='Bersaglio effettivamente entro portata').check();expect(stroke).to_contain_text('Attacco riuscito');atk.get_by_role('button',name='REGISTRA ESITO').click();a=save93();assert a['turno_gioco']['attacks'][0]['outcome']=='hit' and a['turno_gioco']['attacks'][0]['strokeLuck']['originalOutcome']=='miss' and next(r for r in a['risorse_gioco'] if r['id']=='tf:stroke-luck')['usati']==1,a
  page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('ability');expect(page.locator('option[value="stroke-luck"]')).to_have_count(0)
  fresh93('Ladro 20 · Colpo di Fortuna su prova',base);page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('ability');page.locator('label').filter(has_text=re.compile(r'^Caratteristica')).locator('select').first.select_option('int');page.get_by_label('Risultato naturale del d20',exact=True).fill('2');page.get_by_label('Privilegio sul tiro').select_option('stroke-luck');page.get_by_label('CD della prova fallita').fill('19');expect(T('check-result')).to_contain_text('21');page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click();a=save93();assert next(r for r in a['risorse_gioco'] if r['id']=='tf:stroke-luck')['usati']==1 and not a.get('turno_gioco',{}).get('action',False),a
  print('ROGUE 20 STROKE OF LUCK REAL WEAPON MISS TO HIT, ONE SHARED RESOURCE SAVED',flush=True)
  c={**base,'livello':5,'livelli_classi':[{'classe':'Ladro','livello':2,'sottoclasse':''},{'classe':'Guerriero','livello':3,'sottoclasse':'Campione'}],'sottoclasse':'','dadi_vita':'2d8 + 3d10','bonus_competenza':'+3'}
  fresh93('Ladro 2 / Guerriero 3 · Azione Scaltra',c);T('class-open-cunning').click();T('class-use-cunning').click();expect(T('turn-dash-budget')).to_contain_text('18 m');page.get_by_text('Altre azioni',exact=True).click();page.get_by_role('button',name='Scatto',exact=True).click();expect(T('turn-dash-budget')).to_contain_text('27 m');a=save93();assert a['turno_gioco']['bonus'] and a['turno_gioco']['action'] and a['turno_gioco']['cunning']['kind']=='dash',a
  T('turn-next-round').click();T('class-open-cunning').click();page.locator('label').filter(has_text=re.compile(r'^Opzione')).locator('select').first.select_option('Nascondersi');T('class-use-cunning').click();expect(T('cunning-hide-turn')).to_contain_text('completa la prova');page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('skill');page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Furtività');hide=T('cunning-hide');hide.get_by_label('Creatura rispetto alla quale ti nascondi').fill('Guardia dimostrativa');hide.get_by_label('Percezione/CD effettiva confermata').fill('12');hide.get_by_role('checkbox',name='Il Master conferma che posso nascondermi').check();page.get_by_label('Risultato naturale del d20',exact=True).fill('16');expect(T('cunning-hide-preview')).to_contain_text('Tentativo riuscito');page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click();a=save93();assert a['turno_gioco']['bonus'] and not a['turno_gioco']['action'] and a['azione_scaltra_gioco']['last']['success'],a
  print('ROGUE/FIGHTER: CUNNING DASH PLUS ACTION DASH AND REAL STEALTH PENDING BONUSACTION SAVED',flush=True)
  cleric={**base,'classe':'Chierico','sottoclasse':'Dominio della Vita','livello':10,'dadi_vita':'10d8','bonus_competenza':'+4'}
  fresh93('Chierico 10 · Intervento Divino',cleric);d=T('divine-intervention-panel');d.get_by_label('Aiuto effettivamente richiesto').fill('Aiuto per gli abitanti');d.get_by_label('Risultato effettivo d100').fill('10');expect(d).to_contain_text('Intervento riuscito');d.get_by_role('button',name='INVOCA INTERVENTO · AZIONE').click();expect(d).to_contain_text('7 giorni rimanenti');d.get_by_label('Effetto effettivamente deciso').fill('Il Master concede aiuto narrativo');d.get_by_role('button',name='REGISTRA AIUTO').click();a=save93();assert a['turno_gioco']['action'] and not a['turno_gioco']['bonus'],a
  print('CLERIC 10 DIVINE INTERVENTION REAL D100 SUCCESS AND GM EFFECT SAVED',flush=True)
  # Actual walking segments, terrain cost and both Dash budgets, across classes.
  fresh93('Ladro 2 / Guerriero 3 · Movimento registrato',c);page.get_by_text('Movimento e salti',exact=True).click();page.locator('label').filter(has_text=re.compile(r'^Tipo di terreno')).locator('select').first.select_option('nonmagical');page.get_by_label('Distanza sul terreno (m)').fill('3');walk=T('walking-ledger');walk.get_by_role('button',name='REGISTRA TRATTO A PIEDI').click();expect(walk).to_contain_text('rimangono 3 m');T('class-open-cunning').click();T('class-use-cunning').click();expect(walk).to_contain_text('rimangono 12 m');a=save93();assert a['turno_gioco']['walkingMovement']['cost']==6 and a['turno_gioco']['bonus'] and not a['turno_gioco']['action'],a
  print('MULTICLASS REAL WALKING DIFFICULT TERRAIN AND CUNNING DASH BUDGET SAVED',flush=True)
  ranger={**base,'classe':'Esploratore','sottoclasse':'','livello':18,'dadi_vita':'18d10'}
  fresh93('Esploratore 18 · Svanire e Sensi Ferini',ranger);r=T('ranger-base-panel');r.get_by_text('Tentativo di seguire le tue tracce',exact=True).click();t=T('ranger-trail');t.get_by_label('Chi tenta di seguire le tracce').fill('Cacciatore dimostrativo');expect(t).to_contain_text('Non può seguire');t.get_by_role('button',name='REGISTRA TENTATIVO').click();r.get_by_text('Sensi Ferini',exact=True).click();r.get_by_label('Creatura effettiva').fill('Creatura invisibile');r.get_by_label('Distanza dalla creatura (m)').fill('9');r.get_by_role('checkbox',name='Creatura invisibile').check();r.get_by_label('Posizione percepita').fill('Presso la porta');r.get_by_role('button',name='REGISTRA SENSI FERINI').click();a=save93();assert a['ranger_tracce_gioco']['last']['blocked'] and a['ranger_sensi_ferini_gioco']['last']['located'] and not a.get('turno_gioco',{}).get('action',False),a
  print('RANGER SAVED ACTUAL NONMAGICAL TRACKING BLOCK AND FERALSENSE LOCATION WITHOUT SIGHT',flush=True)
  stars={**base,'classe':'Druido','sottoclasse':'Circolo delle Stelle','livello':6,'sag':18,'dadi_vita':'6d8','bonus_competenza':'+3','equipaggiamento':['Bastone Ferrato']}
  fresh93('Druido 6 · Presagio Cosmico',stars);o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('4');o.get_by_role('button',name='REGISTRA PRESAGIO').click();o.locator('label').filter(has_text=re.compile(r'^Tiro da modificare')).locator('select').first.select_option('save');o.locator('label').filter(has_text=re.compile(r'^Bersaglio')).locator('select').first.select_option('visible');o.get_by_label('Creatura effettiva visibile').fill('Alleato dimostrativo');o.get_by_label('Distanza in metri').fill('9');o.get_by_label('Risultato d6').fill('3');expect(o.get_by_role('button',name='APPLICA PRIMA DEL TIRO')).to_be_disabled();o.get_by_role('checkbox',name='La creatura deve ancora effettuare il tiro.').check();o.get_by_role('button',name='APPLICA PRIMA DEL TIRO').click();expect(T('cosmic-omen-last')).to_contain_text('+3');a=save93();assert a['presagio_cosmico_gioco']['last']['name']=='Alleato dimostrativo' and a['presagio_cosmico_gioco']['last']['modifier']==3 and a['turno_gioco']['reaction'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:cosmic-omen')['usati']==1,a
  print('STARRY DRUID 6 ACTUAL COSMIC OMEN BEFORE ROLL, NAMED ALLY, REACTION AND SHARED RESERVE SAVED',flush=True)
  fresh93('Druido 6 · Presagio su prova propria',stars);o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('4');o.get_by_role('button',name='REGISTRA PRESAGIO').click();o.locator('label').filter(has_text=re.compile(r'^Tiro da modificare')).locator('select').first.select_option('check');o.get_by_label('Risultato d6').fill('3');o.get_by_role('checkbox',name='La creatura deve ancora effettuare il tiro.').check();o.get_by_role('button',name='APPLICA PRIMA DEL TIRO').click();page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('ability');page.locator('label').filter(has_text=re.compile(r'^Caratteristica')).locator('select').first.select_option('sag');page.get_by_label('Risultato naturale del d20',exact=True).fill('7');expect(T('check-result')).to_contain_text('Presagio Cosmico +3');expect(T('check-result')).to_contain_text('14');page.get_by_role('button',name='REGISTRA UTILIZZO E RISULTATO').click();a=save93();assert a['presagio_cosmico_gioco']['last']['applied']=={'via':'sheet','total':14} and next(r for r in a['risorse_gioco'] if r['id']=='tf:cosmic-omen')['usati']==1,a
  print('STARRY DRUID 6 SELF CHECK ACTUAL OMEN BONUS APPLIED ONCE AUTOMATICALLY SAVED',flush=True)
  fresh93('Druido 6 · Presagio su attacco Arciere',stars);T('starry-open').click();T('starry-select-archer').click();T('starry-activate').click();o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('4');o.get_by_role('button',name='REGISTRA PRESAGIO').click();o.get_by_label('Risultato d6').fill('3');o.get_by_role('checkbox',name='La creatura deve ancora effettuare il tiro.').check();o.get_by_role('button',name='APPLICA PRIMA DEL TIRO').click()
  for key,val in {'target':'Guardia dimostrativa','distance':'12','ac':'17','first':'8'}.items():T('starry-attack-'+key).fill(val)
  expect(T('starry-attack-outcome')).to_contain_text('Presagio Cosmico +3');expect(T('starry-attack-outcome')).to_contain_text('18 contro CA 17: colpito');T('starry-roll-0').fill('5');T('starry-attack-submit').click();a=save93();assert a['presagio_cosmico_gioco']['last']['applied']=={'via':'sheet','total':18} and a['turno_gioco']['lastStarryArcher']['omenModifier']==3 and a['turno_gioco']['lastStarryArcher']['damage']==9,a
  print('STARRY DRUID 6 ARCHER MISS-TO-HIT WITH ACTUAL OMEN AUTOMATICALLY SAVED',flush=True)
  bolt={'id':'reference:fixture-v106-starbolt','reference_ids':['fixture-v106-starbolt'],'name':'Dardo Tracciante','type':'spell','referenceOnly':True,'source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'Istantanea','concentrazione':'No','gittata':'36 m','attacco_incantesimo':'ranged','tipi_danno':['radioso'],'danno_dadi_verificati':{'count':4,'sides':6,'up':1,'fixed':0,'mode':'attack'}}}
  catalog.setdefault('baseSpells',[]);catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name')!='Dardo Tracciante']+[bolt];catalog.setdefault('spellAccess',[]);catalog['spellAccess']=[x for x in catalog['spellAccess'] if x.get('name')!='Dardo Tracciante']+[{'name':'Dardo Tracciante','parent':'Druido','subclass':'Circolo delle Stelle','classLevel':2,'spellLevel':1,'mode':'prepared','source':src,'requires':'star-map','freeFeature':'star-bolt'}]
  fresh93('Druido 6 · Presagio su Dardo Tracciante gratuito',{**stars,'slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'}]});o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('4');o.get_by_role('button',name='REGISTRA PRESAGIO').click();o.get_by_label('Risultato d6').fill('3');o.get_by_role('checkbox',name='La creatura deve ancora effettuare il tiro.').check();o.get_by_role('button',name='APPLICA PRIMA DEL TIRO').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Dardo Tracciante',exact=False).first.click();aug=living.locator('details').filter(has=page.get_by_text(re.compile(r'^Modificatori del tiro per colpire · Presagio Cosmico$')));aug.locator('summary').click();aug.get_by_role('checkbox',name=re.compile('Registra tiro effettivo')).check();aug.get_by_label('Bersaglio',exact=True).fill('Guardia dimostrativa');aug.get_by_label('Primo d20 effettivo').fill('8');aug.get_by_label('CA effettiva bersaglio').fill('17');expect(aug).to_contain_text('Totale 18 contro CA 17');damage=living.locator('details').filter(has=page.get_by_text(re.compile(r'^Calcola danni ·'))).first;damage.locator('summary').click()
  for i,val in enumerate(('4','5','3','6')):damage.locator('input[type=number]').nth(i).fill(val)
  living.get_by_role('button',name=re.compile(r'^LANCIA SENZA SLOT ·')).click();a=save93();assert a['presagio_cosmico_gioco']['last']['applied']=={'via':'sheet','total':18} and a['turno_gioco']['lastSpellAugment']['omenModifier']==3 and a['slot_incantesimi'][0]['usati']==0,a
  print('STARRY DRUID 6 GUIDING BOLT FREE CAST AND AUTOMATIC OMEN SAVED',flush=True)
  staff={'id':'fixture-v107-staff','name':'Bastone Ferrato','source':src,'category':'semplice_mischia','damageDice':'1d6','damageType':'contundente','properties':'Versatile (1d8)','finesse':False,'thrown':False,'twoHanded':False}
  catalog['weapons']=[w for w in catalog['weapons'] if w.get('name','').lower()!='bastone ferrato']+[staff]
  fresh93('Druido 6 · Presagio su bastone',{**stars,'for':14});o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('4');o.get_by_role('button',name='REGISTRA PRESAGIO').click();o.get_by_label('Risultato d6').fill('3');o.get_by_role('checkbox',name='La creatura deve ancora effettuare il tiro.').check();o.get_by_role('button',name='APPLICA PRIMA DEL TIRO').click();atk=T('combat-attack-panel');T('play-attack').click();atk.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option(staff['id']);atk.locator('label').filter(has_text=re.compile(r'^Risultato naturale')).locator('input').fill('9');omen=T('cosmic-omen-weapon');omen.get_by_label('Bersaglio del colpo').fill('Guardia dimostrativa');omen.get_by_label('CA effettiva del bersaglio (inclusa copertura)').fill('17');expect(T('cosmic-omen-weapon-preview')).to_contain_text('17 contro CA 17: colpito');expect(atk.get_by_label('Esito del tiro')).to_be_disabled();atk.get_by_role('button',name='REGISTRA ESITO').click();a=save93();assert a['presagio_cosmico_gioco']['last']['applied']=={'via':'sheet','total':17} and a['turno_gioco']['attacks'][0]['omenModifier']==3 and a['turno_gioco']['attacks'][0]['outcome']=='hit',a
  print('STARRY DRUID 6 ACTUAL STAFF ATTACK OMEN AUTOMATIC OUTCOME SAVED',flush=True)
  if not any(r['name']=='Monaco' for r in catalog['classes']):catalog['classes'].append({'name':'Monaco','source':src,'progression':[{'level':3,'label':'Tradizione Monastica'}]})
  if not any(r['name']=="Via dell'Anima Solare" for r in catalog['subclasses']):catalog['subclasses'].append({'name':"Via dell'Anima Solare",'parent':'Monaco','source':src,'id':'fixture-sun','progression':[{'level':3,'label':'Dardo del Sole Radioso'}]})
  solar={**stars,'classe':'Monaco','sottoclasse':"Via dell'Anima Solare",'livello':9,'livelli_classi':[{'classe':'Monaco','livello':3,'sottoclasse':"Via dell'Anima Solare"},{'classe':'Druido','livello':6,'sottoclasse':'Circolo delle Stelle'}],'des':18,'dadi_vita':'9d8','bonus_competenza':'+4'}
  fresh93('Monaco 3 / Druido 6 · Presagio e Dardo Solare',solar);o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('4');o.get_by_role('button',name='REGISTRA PRESAGIO').click();o.get_by_label('Risultato d6').fill('3');o.get_by_role('checkbox',name='La creatura deve ancora effettuare il tiro.').check();o.get_by_role('button',name='APPLICA PRIMA DEL TIRO').click();sun=T('sun-soul');sun.get_by_text(re.compile(r'^Dardo del Sole Radioso ·')).click();sun.get_by_label('Creatura bersaglio').fill('Guardia dimostrativa');sun.get_by_label('Distanza (m)',exact=True).fill('9');sun.get_by_label('Primo d20 effettivo').fill('8');sun.get_by_label('CA del bersaglio senza copertura (se nota)').fill('18');expect(sun).to_contain_text('19 · Colpito');sun.get_by_label('d4 radioso · 1',exact=True).fill('3');sun.get_by_role('button',name='REGISTRA DARDO').click();a=save93();assert a['presagio_cosmico_gioco']['last']['applied']=={'via':'sheet','total':19} and a['turno_gioco']['attacks'][0]['omenModifier']==3 and a['turno_gioco']['attacks'][0]['sunDamage']==7,a
  print('STARS DRUID AND SUN MONK REAL SOLAR BOLT OMEN SAVED',flush=True)
  fresh93('Druido 6 · Presagio in Forma Selvatica',stars);o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('4');o.get_by_role('button',name='REGISTRA PRESAGIO').click();T('class-open-wild-shape').click();page.locator('label').filter(has_text=re.compile(r'^Forma disponibile')).locator('select').first.select_option('fixture-wolf');T('class-use-wild-shape').click();T('turn-next-round').click();o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('3');o.get_by_role('checkbox',name='La creatura deve ancora effettuare il tiro.').check();o.get_by_role('button',name='APPLICA PRIMA DEL TIRO').click();w=T('wild-attack-panel');w.get_by_label('Attacco forma 1').select_option('1');w.get_by_label('Bersaglio effettivo').fill('Guardia dimostrativa');w.get_by_label('Distanza effettiva del bersaglio (metri)').fill('1.5');w.get_by_label('Primo d20').fill('8');w.get_by_label('CA effettiva (se nota)').fill('17');expect(T('wild-attack-preview')).to_contain_text('totale 17');expect(T('wild-attack-preview')).to_contain_text('Presagio Cosmico +3');w.get_by_role('button',name='REGISTRA ATTACCHI DELLA FORMA').click();a=save93();assert a['presagio_cosmico_gioco']['last']['applied']=={'via':'sheet','total':17} and a['turno_gioco']['attacks'][0]['omenModifier']==3,a
  print('STARS DRUID WILD SHAPE ACTUAL BITE OMEN SAVED',flush=True)
  berry={'id':'reference:fixture-v107-berry','reference_ids':['fixture-v107-berry'],'name':'Bacche Benefiche','type':'spell','referenceOnly':True,'source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'Istantanea','concentrazione':'No'}}
  catalog.setdefault('baseSpells',[]);catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name')!='Bacche Benefiche']+[berry];catalog.setdefault('baseSpellAccess',[]);catalog['baseSpellAccess']=[x for x in catalog['baseSpellAccess'] if x.get('name')!='Bacche Benefiche']+[{'name':'Bacche Benefiche','spellLevel':1,'classes':['druid','ranger'],'coreIndexed':True}]
  life={**stars,'livello':6,'livelli_classi':[{'classe':'Druido','livello':5,'sottoclasse':'Circolo delle Stelle'},{'classe':'Chierico','livello':1,'sottoclasse':'Dominio della Vita'}],'incantesimi':[{'nome':'Bacche Benefiche','classe_incantatrice':'druid','livello_incantesimo':1,'reference_id':'fixture-v107-berry'}],'slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'}]}
  fresh93('Druido 5 / Chierico 1 · Bacche Benefiche',life);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Bacche Benefiche',exact=False).first.click();q=T('goodberry-cast-count');q.locator('select').select_option('7');expect(q).to_contain_text('4 PF ciascuna');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();T('play-tab-combat').click();b=T('goodberry-inventory');b.locator('summary').click();expect(b).to_contain_text('7 rimaste');expect(b.get_by_role('button',name='MANGIA UNA BACCA · AZIONE')).to_be_disabled();T('turn-next-round').click();b.get_by_role('button',name='MANGIA UNA BACCA · AZIONE').click();a=save93();assert a['bacche_benefiche_gioco']['batches'][0]['quantity']==6 and a['bacche_benefiche_gioco']['batches'][0]['per']==4 and int(a['pf_attuali'])==89 and a['slot_incantesimi'][0]['usati']==1,a
  b.get_by_label('Creatura effettiva').fill('Alleato dimostrativo');b.get_by_label('Bacche consegnate').fill('2');b.get_by_role('checkbox',name='Consegna avvenuta, senza presumere che siano state consumate.').check();b.get_by_role('button',name='REGISTRA CONSEGNA').click();expect(T('goodberry-last')).to_contain_text('nessuna cura registrata');b.get_by_label('Minuti di gioco trascorsi non già registrati').fill('1440');b.get_by_role('button',name='REGISTRA TEMPO').click();a=save93();assert a['bacche_benefiche_gioco']['batches']==[] and int(a['pf_attuali'])==89,a
  print('LIFE CLERIC DRUID ACTUAL GOODBERRIES CAST, FOUR HP, ACTION, TRANSFER AND GAME-TIME EXPIRY SAVED',flush=True)
  # Sorcerer 5/Wizard 2: one actual shared spell, class-specific DC and metamagic points.
  if not any(r['name']=='Stregone' for r in catalog['classes']):catalog['classes'].append({'name':'Stregone','source':src,'progression':[{'level':2,'label':'Punti Stregoneria'},{'level':3,'label':'Metamagia'}]})
  burn={'id':'reference:fixture-v108-burn','reference_ids':['fixture-v108-burn'],'name':'Mani Brucianti','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'Istantanea','concentrazione':'No','tiro_salvezza':'Destrezza','gittata':'Incantatore (cono 4,5 m)','infligge_danno':True,'tipi_danno':['fuoco'],'danno_dadi_verificati':{'count':3,'sides':6,'up':1,'fixed':0,'mode':'save','saveSuccess':'half'}}}
  hold={'id':'reference:fixture-v108-hold','reference_ids':['fixture-v108-hold'],'name':'Blocca Persone','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':2,'tempo_lancio':'1 azione','durata':'Concentrazione, fino a 1 minuto','concentrazione':'Sì','tiro_salvezza':'Saggezza','gittata':'18 m'}}
  catalog.setdefault('baseSpells',[]);catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name') not in (burn['name'],hold['name'])]+[burn,hold];catalog.setdefault('baseSpellAccess',[]);catalog['baseSpellAccess']=[x for x in catalog['baseSpellAccess'] if x.get('name') not in (burn['name'],hold['name'])]+[{'name':burn['name'],'spellLevel':1,'classes':['sorcerer','wizard'],'coreIndexed':True},{'name':hold['name'],'spellLevel':2,'classes':['sorcerer','wizard'],'coreIndexed':True}]
  sorc={'classe':'Stregone','sottoclasse':'','livello':7,'livelli_classi':[{'classe':'Stregone','livello':5,'sottoclasse':''},{'classe':'Mago','livello':2,'sottoclasse':''}],'regolamento':'2014','for':10,'des':14,'cos':14,'int':18,'sag':12,'car':16,'punti_ferita':'50','pf_attuali':'45','classe_armatura':'12','velocita':'9 m','dadi_vita':'7d6','bonus_competenza':'+3','metamagia_conosciuta':['careful','heightened'],'slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'},{'livello':2,'totale':3,'usati':0,'recupero':'lungo'}],'incantesimi':[{'nome':burn['name'],'classe_incantatrice':c,'livello_incantesimo':1,'reference_id':burn['reference_ids'][0]} for c in ('sorcerer','wizard')]+[{'nome':hold['name'],'classe_incantatrice':'sorcerer','livello_incantesimo':2,'reference_id':hold['reference_ids'][0]}]}
  fresh93('Stregone e Mago · Incantesimo Intensificato',sorc);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Mani Brucianti',exact=False).first.click();T('spell-metamagic').select_option('heightened');q=T('metamagic-save-inputs');q.get_by_label('Creatura bersaglio').fill('Orco dimostrativo');q.get_by_label('Classe effettiva del lancio').select_option('wizard');q.get_by_label('Primo d20').fill('6');q.get_by_label('Secondo d20').fill('19');q.get_by_label('Modificatore del tiro salvezza').fill('2');expect(T('metamagic-save-preview')).to_contain_text('TS 8 / CD 15 · fallito');living.get_by_text(re.compile(r'^Calcola danni · 3d6')).click();
  for i,val in enumerate(('3','4','5'),1):living.get_by_label('d6 · '+str(i),exact=True).fill(val)
  expect(T('spell-damage-result')).to_contain_text('Danno calcolato: 12');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();assert a['turno_gioco']['lastMetamagicSave']['dc']==15 and a['turno_gioco']['lastMetamagicSave']['total']==8 and a['turno_gioco']['lastSpellDamage']['total']==12 and next(r for r in a['risorse_gioco'] if r['id']=='tf:sorcery')['usati']==3 and a['slot_incantesimi'][0]['usati']==1,a
  print('SORCERER WIZARD HEIGHTENED ACTUAL FIRST SAVE AND CLASS DC, DAMAGE AND THREE POINTS SAVED',flush=True)
  fresh93('Stregone e Mago · Incantesimo Preciso',sorc);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Mani Brucianti',exact=False).first.click();T('spell-metamagic').select_option('careful');q=T('metamagic-save-inputs');q.get_by_label('Creature protette, una per riga').fill('Compagno dimostrativo\nAlleato dimostrativo');expect(T('metamagic-save-preview')).to_contain_text('TS superato automaticamente');living.get_by_text(re.compile(r'^Calcola danni · 3d6')).click();living.locator('label').filter(has_text=re.compile(r'^Esito al tavolo')).locator('select').first.select_option('failure');
  for i,val in enumerate(('3','4','5'),1):living.get_by_label('d6 · '+str(i),exact=True).fill(val)
  expect(T('metamagic-save-preview')).to_contain_text('6 danni ciascuno');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();assert a['turno_gioco']['lastMetamagicSave']['targets']==['Compagno dimostrativo','Alleato dimostrativo'] and a['turno_gioco']['lastMetamagicSave']['baseDamage']==6 and a['turno_gioco']['lastSpellDamage']['total']==12 and next(r for r in a['risorse_gioco'] if r['id']=='tf:sorcery')['usati']==1,a
  print('SORCERER CAREFUL ACTUAL TWO PROTECTED CREATURES, HALF VS ENEMY FULL, ONE POINT SAVED',flush=True)
  fresh93('Stregone · Intensificato sul primo TS in attesa',sorc);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Blocca Persone',exact=False).first.click();T('spell-metamagic').select_option('heightened');q=T('metamagic-save-inputs');q.get_by_label('Creatura bersaglio').fill('Guardia dimostrativa');q.get_by_label('Primo tiro salvezza').select_option('later');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();assert a['effetti_attivi'][0]['metamagic_save']['pending'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:sorcery')['usati']==3,a
  T('turn-next-round').click();T('play-tab-spells').click();q=T('pending-metamagic-save');q.locator('summary').click();q.get_by_label('Primo d20').fill('15');q.get_by_label('Secondo d20').fill('4');q.get_by_label('Modificatore del tiro salvezza').fill('2');q.get_by_role('button',name='REGISTRA PRIMO TIRO').click();a=save93();assert not a['effetti_attivi'][0]['metamagic_save']['pending'] and a['effetti_attivi'][0]['metamagic_save']['total']==6 and next(r for r in a['risorse_gioco'] if r['id']=='tf:sorcery')['usati']==3 and a['slot_incantesimi'][1]['usati']==1,a
  print('SORCERER LATER FIRST SAVE RESOLVED AFTER NEXT ROUND WITHOUT ANOTHER SLOT OR POINT',flush=True)
  # Actual surge result 49 blocks verbal casting but a verified Subtle cast works.
  if not any(r['name']=='Magia Selvaggia' for r in catalog['subclasses']):catalog['subclasses'].append({'name':'Magia Selvaggia','parent':'Stregone','source':src,'id':'fixture-v108-wild','progression':[{'level':1,'label':'Impulso di Magia Selvaggia'}]})
  burn['attributes']['casting_components_verified']={'verbal':True,'somatic':True,'material':True,'materialExempt':True}
  wild={**sorc,'classe':'Stregone','sottoclasse':'Magia Selvaggia','livello':5,'livelli_classi':[{'classe':'Stregone','livello':5,'sottoclasse':'Magia Selvaggia'}],'dadi_vita':'5d6','metamagia_conosciuta':['subtle'],'incantesimi':[{'nome':burn['name'],'classe_incantatrice':'sorcerer','livello_incantesimo':1,'reference_id':burn['reference_ids'][0]}]}
  wild.pop('livelli_classi',None)
  fresh93('Stregone Magia Selvaggia · Incantesimo Celato',wild);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Mani Brucianti',exact=False).first.click();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();T('play-tab-combat').click();w=T('sorcerer-wild');w.get_by_label('Decisione del DM').select_option('check');w.get_by_label('d20 effettivo').fill('1');w.get_by_label('d100 effettivo').fill('49');w.get_by_role('button',name='REGISTRA IMPULSO').click();expect(w).to_contain_text('Non puoi parlare');T('turn-next-round').click();T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Mani Brucianti',exact=False).first.click();expect(living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True)).to_be_disabled();T('spell-metamagic').select_option('subtle');expect(living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True)).to_be_enabled();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();assert a['turno_gioco']['lastSubtleCasting']['muted'] and a['turno_gioco']['lastSubtleCasting']['materialRequired'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:sorcery')['usati']==1 and a['slot_incantesimi'][0]['usati']==2,a
  print('WILD SORCERER MUTE SURGE REAL SUBTLE CAST, MATERIAL NOT WAIVED AND ONE POINT SAVED',flush=True)
  # Ranger 18/Druid 2 retains Feral Senses in a real natural attack, not sight for opportunity attacks.
  feral={**sorc,'classe':'Ranger','sottoclasse':'','livello':20,'livelli_classi':[{'classe':'Ranger','livello':18,'sottoclasse':''},{'classe':'Druido','livello':2,'sottoclasse':'Circolo delle Stelle'}],'sag':18,'dadi_vita':'18d10 + 2d8','bonus_competenza':'+6','metamagia_conosciuta':[],'incantesimi':[],'slot_incantesimi':[]}
  fresh93('Ranger 18 / Druido 2 · Sensi Ferini in Forma Selvatica',feral);T('class-open-wild-shape').click();page.locator('label').filter(has_text=re.compile(r'^Forma disponibile')).locator('select').first.select_option('fixture-wolf');T('class-use-wild-shape').click();T('turn-next-round').click();w=T('wild-attack-panel');w.get_by_label('Attacco forma 1').select_option('1');w.get_by_label('Bersaglio effettivo').fill('Creatura invisibile');w.get_by_label('Distanza effettiva del bersaglio (metri)').fill('1.5');w.get_by_role('checkbox',name='Non riesco a vedere il bersaglio').check();expect(T('wild-visibility-note')).to_contain_text('Sensi Ferini');w.get_by_label('Primo d20').fill('12');w.get_by_label('CA effettiva (se nota)').fill('17');expect(T('wild-attack-preview')).to_contain_text('totale 18');w.get_by_role('button',name='REGISTRA ATTACCHI DELLA FORMA').click();a=save93();assert a['turno_gioco']['attacks'][0]['formUnseen'] and a['turno_gioco']['attacks'][0]['feralUnseen'] and a['turno_gioco']['attacks'][0]['roll']=='normal',a
  T('turn-next-round').click();w.get_by_label('Tipo azione forma').select_option('opportunity');w.get_by_label('Attacco forma 1').select_option('1');w.get_by_label('Bersaglio effettivo').fill('Creatura invisibile');w.get_by_label('Distanza effettiva del bersaglio (metri)').fill('1.5');w.get_by_role('checkbox',name='Non riesco a vedere il bersaglio').check();w.get_by_label('Primo d20').fill('12');w.get_by_label('CA effettiva (se nota)').fill('17');expect(w.get_by_role('button',name='REGISTRA ATTACCHI DELLA FORMA')).to_be_disabled();expect(w).to_contain_text('Sensi Ferini non concede vista')
  print('RANGER DRUID REAL WILD ATTACK FERAL SENSES, UNSEEN OPPORTUNITY BLOCKED',flush=True)
  # The Star Map ritual advances real time only when it was not already counted.
  guide={'id':'reference:fixture-v109-guide','reference_ids':['fixture-v109-guide'],'name':'Guida','type':'spell','referenceOnly':True,'source':src,'attributes':{'livello':0,'tempo_lancio':'1 azione','durata':'Concentrazione, fino a 1 minuto','concentrazione':'Sì'}}
  bolt={'id':'reference:fixture-v109-bolt','reference_ids':['fixture-v109-bolt'],'name':'Dardo Tracciante','type':'spell','referenceOnly':True,'source':src,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'Istantanea','concentrazione':'No'}}
  catalog.setdefault('subclassSpells',[]);catalog['subclassSpells']=[x for x in catalog['subclassSpells'] if x.get('name') not in ('Guida','Dardo Tracciante')]+[guide,bolt];catalog.setdefault('spellAccess',[]);catalog['spellAccess']=[x for x in catalog['spellAccess'] if x.get('requires')!='star-map']+[{'name':guide['name'],'parent':'Druido','subclass':'Circolo delle Stelle','classLevel':2,'spellLevel':0,'mode':'prepared','source':src,'requires':'star-map'},{'name':bolt['name'],'parent':'Druido','subclass':'Circolo delle Stelle','classLevel':2,'spellLevel':1,'mode':'prepared','source':src,'requires':'star-map','freeFeature':'star-bolt'}]
  lostMap={**stars,'carta_celeste_smarrita':True,'carta_celeste_riposta':False,'risorse_gioco':[{'id':'tf:star-bolt','nome':'Dardo Tracciante','totale':3,'usati':1,'recupero':'lungo'}],'bacche_benefiche_gioco':{'version':1,'serial':1,'batches':[{'id':1,'quantity':2,'level':1,'life':False,'per':1,'remaining':500}],'last':None},'effetti_attivi':[{'id':'timed-map-fixture','name':'Effetto dimostrativo','kind':'spell','concentration':False,'mode':'rounds','remaining_rounds':600,'note':'','duration_label':'1 ora'}]};lostMap.pop('livelli_classi',None)
  fresh93('Druido 6 · Carta Celeste ricreata e scadenze',lostMap);T('play-tab-spells').click();m=T('star-map-panel');m.locator('summary').click();T('star-map-minutes').fill('59');expect(m.get_by_role('button',name='REGISTRA CARTA RICREATA')).to_be_disabled();T('star-map-minutes').fill('60');m.get_by_role('button',name='REGISTRA CARTA RICREATA').click();a=save93();assert a['turno_gioco']['round']==601 and not a['carta_celeste_smarrita'] and not a['effetti_attivi'] and not a['bacche_benefiche_gioco']['batches'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:star-bolt')['usati']==1,a
  fresh93('Druido 6 · Carta Celeste durante riposo già registrato',lostMap);T('play-tab-spells').click();m=T('star-map-panel');m.locator('summary').click();T('star-map-minutes').fill('60');m.get_by_role('checkbox',name=re.compile('Questo tempo è già stato registrato')).check();m.get_by_role('button',name='REGISTRA CARTA RICREATA').click();a=save93();assert a.get('turno_gioco',{}).get('round',1)==1 and not a['carta_celeste_smarrita'] and a['effetti_attivi'][0]['remaining_rounds']==600 and a['bacche_benefiche_gioco']['batches'][0]['remaining']==500,a
  print('STARRY MAP REAL RITUAL TIME EXPIRES BERRIES AND EFFECTS WITHOUT DOUBLE COUNT OR REFILL',flush=True)
  # Feral Senses must apply to the real bonus-action ranged spell attack and the 4 individual beams.
  feral109={**base,'classe':'Ranger','sottoclasse':'','livello':20,'livelli_classi':[{'classe':'Ranger','livello':18,'sottoclasse':''},{'classe':'Druido','livello':2,'sottoclasse':'Circolo delle Stelle'}],'sag':18,'car':18,'des':14,'dadi_vita':'18d10 + 2d8','bonus_competenza':'+6','incantesimi':[],'slot_incantesimi':[]}
  fresh93('Ranger 18 Druido 2 · Sensi Ferini Arciere',feral109);T('starry-open').click();T('starry-select-archer').click();T('starry-activate').click();q=T('starry-actual-attack');q.get_by_role('checkbox',name='Non riesco a vedere la creatura bersaglio').check();expect(T('starry-feral-note')).to_contain_text('Sensi Ferini');
  for key,val in {'target':'Creatura invisibile','distance':'9','ac':'17','first':'9'}.items():T('starry-attack-'+key).fill(val)
  expect(T('starry-attack-outcome')).to_contain_text('19 contro CA 17: colpito');T('starry-roll-0').fill('5');T('starry-attack-submit').click();a=save93();assert a['turno_gioco']['lastStarryArcher']['feralUnseen'] and a['turno_gioco']['lastStarryArcher']['roll']=='normal' and a['turno_gioco']['lastStarryArcher']['damage']==9,a
  print('RANGER STARS DRUID ACTUAL INVISIBLE CREATURE ARCHER HIT WITHOUT SIGHT DISADVANTAGE',flush=True)
  if not any(r['name']=='Warlock' for r in catalog['classes']):catalog['classes'].append({'name':'Warlock','source':src,'progression':[{'level':2,'label':'Suppliche Occulte'}]})
  blast109={'id':'reference:fixture-v109-blast','reference_ids':['fixture-v109-blast'],'name':'Deflagrazione Occulta','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':0,'tempo_lancio':'1 azione','durata':'Istantanea','concentrazione':'No','gittata':'36 m','attacco_incantesimo':'ranged','tipi_danno':['forza'],'danno_dadi_verificati':{'mode':'attack','count':1,'sides':10,'up':0,'fixed':0,'per':'beam'}}};catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name')!=blast109['name']]+[blast109];catalog['baseSpellAccess']=[x for x in catalog['baseSpellAccess'] if x.get('name')!=blast109['name']]+[{'name':blast109['name'],'spellLevel':0,'classes':['warlock'],'coreIndexed':True}]
  war={**feral109,'livelli_classi':[{'classe':'Ranger','livello':18,'sottoclasse':''},{'classe':'Warlock','livello':2,'sottoclasse':''}],'dadi_vita':'18d10 + 2d8','suppliche_conosciute':[],'incantesimi':[{'nome':blast109['name'],'classe_incantatrice':'warlock','livello_incantesimo':0,'reference_id':blast109['reference_ids'][0]}]}
  fresh93('Ranger 18 Warlock 2 · Sensi Ferini quattro raggi',war);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Deflagrazione Occulta',exact=False).first.click();beam=T('eldritch-beams');beam.get_by_role('checkbox',name='Calcola tutti i raggi effettivi').check();rows=[beam.get_by_text('Raggio '+str(i),exact=True).locator('..') for i in range(1,5)]
  for i,q in enumerate(rows):
   q.get_by_label('Bersaglio',exact=True).fill('Creatura dimostrativa '+str(i+1));q.get_by_label('Distanza (m)').fill('9');q.get_by_label('CA effettiva del bersaglio').fill('15');q.get_by_label('d20',exact=True).fill('8');
   if i<3:q.get_by_role('checkbox',name='Non vedo il bersaglio').check()
   if i==1:q.get_by_role('checkbox',name=re.compile('Nemico ostile visibile entro')).check();q.get_by_label('Secondo d20').fill('2')
   elif i==2:q.locator('label').filter(has_text=re.compile(r'^Circostanze del tiro')).locator('select').first.select_option('disadvantage');q.get_by_label('Secondo d20').fill('2')
   else:q.get_by_label('d10 forza 1').fill('5')
  expect(rows[0].get_by_test_id('beam-feral-note')).to_contain_text('Sensi Ferini');expect(rows[0].get_by_label('Secondo d20')).to_have_count(0);living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();beams=a['turno_gioco']['lastEldritchBeams'];assert [x['outcome'] for x in beams]==['hit','miss','miss','hit'] and beams[0]['feralUnseen'] and beams[1]['roll']=='disadvantage' and beams[2]['roll']=='disadvantage',a
  print('RANGER WARLOCK FOUR ACTUAL RAYS INDEPENDENT FERAL AND OTHER DISADVANTAGE SAVED',flush=True)
  # The exact Great Old One table alias now points to the existing PHB spell rather than a missing new card.
  if not any(r['name']=='Il Grande Antico' for r in catalog['subclasses']):catalog['subclasses'].append({'name':'Il Grande Antico','parent':'Warlock','source':src,'id':'fixture-v109-old-one','progression':[{'level':1,'label':'Lista Ampliata degli Incantesimi'}]})
  force109={'id':'reference:fixture-v109-force','reference_ids':['fixture-v109-force'],'name':'Allucinazione di Forza','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':2,'tempo_lancio':'1 azione','durata':'Concentrazione, fino a 1 minuto','concentrazione':'Sì','gittata':'18 m','tiro_salvezza':'Intelligenza'}}
  catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name','').lower() not in ('allucinazione di forza','forza fantasmagorica')]+[force109];catalog['baseSpellAccess']=[x for x in catalog['baseSpellAccess'] if x.get('name','').lower() not in ('allucinazione di forza','forza fantasmagorica')]+[{'name':force109['name'],'spellLevel':2,'classes':['sorcerer','wizard','bard'],'coreIndexed':True}];catalog['spellAccess']=[x for x in catalog['spellAccess'] if not (x.get('subclass')=='Il Grande Antico' and x.get('name','').lower() in ('allucinazione di forza','forza fantasmagorica'))]+[{'name':force109['name'],'parent':'Warlock','subclass':'Il Grande Antico','classLevel':3,'spellLevel':2,'mode':'expanded','source':src}]
  oldOne={**base,'classe':'Warlock','sottoclasse':'Il Grande Antico','livello':3,'car':16,'dadi_vita':'3d8','bonus_competenza':'+2','incantesimi':[],'slot_incantesimi':[{'livello':2,'totale':2,'usati':0,'recupero':'breve','tipo':'patto'}]};oldOne.pop('livelli_classi',None)
  fresh93('Warlock Grande Antico · Allucinazione di Forza canonica',oldOne);T('play-tab-spells').click();living=T('living-cards');living.get_by_label('Solo incantesimi nella scheda').uncheck();living.get_by_label('Cerca incantesimi').fill('Allucinazione di Forza');living.get_by_role('button',name='Allucinazione di Forza',exact=False).first.click();expect(living.get_by_role('button',name='AGGIUNGI AL GRIMORIO')).to_be_enabled();living.get_by_role('button',name='AGGIUNGI AL GRIMORIO').click();living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();assert any(x.get('nome')==force109['name'] and x.get('classe_incantatrice')=='warlock' and x.get('livello_incantesimo')==2 for x in a['incantesimi']) and a['slot_incantesimi'][0]['usati']==1 and a['effetti_attivi'][0]['name']==force109['name'],a
  print('GREAT OLD ONE EXACT CANONICAL SPELL PRESENT, LEARNED AND ACTUAL PACT SLOT CAST SAVED',flush=True)
  # Sorcerer/Cleric Life: two named recipients, separate real healing rolls, one slot and sorcery payment.
  if not any(r['name']=='Stregone' for r in catalog['classes']):catalog['classes'].append({'name':'Stregone','source':src,'progression':[{'level':2,'label':'Punti Stregoneria'},{'level':3,'label':'Metamagia'}]})
  if not any(r['name']=='Dominio della Vita' for r in catalog['subclasses']):catalog['subclasses'].append({'name':'Dominio della Vita','parent':'Chierico','source':src,'id':'fixture-v110-life','progression':[{'level':1,'label':'Discepolo della Vita'},{'level':6,'label':'Guaritore Benedetto'}]})
  cure110={'id':'reference:fixture-v110-cure','reference_ids':['fixture-v110-cure'],'name':'Cura Ferite','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'Istantanea','concentrazione':'No','gittata':'Contatto','bersagli_massimi':1,'bersagli_solo_creature':True,'bersagli_aumento_slot':False}}
  word110={'id':'reference:fixture-v110-word','reference_ids':['fixture-v110-word'],'name':'Parola Guaritrice','type':'spell','source':src,'referenceOnly':True,'attributes':{**cure110['attributes'],'tempo_lancio':'1 azione bonus','gittata':'18 metri'}}
  catalog.setdefault('baseSpells',[]);catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name') not in ('Cura Ferite','Parola Guaritrice')]+[cure110,word110];catalog.setdefault('subclassSpells',[]);catalog['subclassSpells']=[x for x in catalog['subclassSpells'] if x.get('name') not in ('Cura Ferite','Parola Guaritrice')];catalog.setdefault('baseSpellAccess',[]);catalog['baseSpellAccess']=[x for x in catalog['baseSpellAccess'] if x.get('name') not in ('Cura Ferite','Parola Guaritrice')]+[{'name':r['name'],'spellLevel':1,'classes':['cleric','druid','bard'],'coreIndexed':True} for r in (cure110,word110)]
  twin110={'classe':'Stregone','sottoclasse':'','livello':9,'livelli_classi':[{'classe':'Stregone','livello':3,'sottoclasse':''},{'classe':'Chierico','livello':6,'sottoclasse':'Dominio della Vita'}],'regolamento':'2014','for':12,'des':12,'cos':14,'int':12,'sag':16,'car':16,'punti_ferita':'80','pf_attuali':'50','classe_armatura':'12','velocita':'9 m','dadi_vita':'3d6 + 6d8','bonus_competenza':'+4','metamagia_conosciuta':['twinned'],'slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'},{'livello':2,'totale':3,'usati':0,'recupero':'lungo'}],'incantesimi':[{'nome':r['name'],'classe_incantatrice':'cleric','livello_incantesimo':1,'reference_id':r['reference_ids'][0]} for r in (cure110,word110)]}
  def twin_cure_ui():
   T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Cura Ferite',exact=False).first.click();T('spell-metamagic').select_option('twinned');q=T('twinned-healing');first=q.get_by_text('Creatura 1',exact=True).locator('..');second=q.get_by_text('Creatura 2',exact=True).locator('..');first.get_by_role('checkbox',name='Me stesso').check();first.get_by_label('Totale 1d8').fill('4');second.get_by_label('Nome della creatura').fill('Alleato dimostrativo');second.get_by_role('checkbox',name='Contatto effettivo').check();second.get_by_label('Totale 1d8').fill('5');expect(T('twinned-healing-preview')).to_contain_text('21 PF complessivi');return living
  fresh93('Stregone 3 Chierico 6 · Cura Gemellata',twin110);living=twin_cure_ui();expect(T('twinned-healing-preview')).to_contain_text('13 PF effettivamente recuperati');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();h=a['turno_gioco']['lastTwinnedHealing'];assert h['selfRestored']==13 and [r['amount'] for r in h['targets']]==[10,11] and int(a['pf_attuali'])==63 and a['slot_incantesimi'][0]['usati']==1 and next(r for r in a['risorse_gioco'] if r['id']=='tf:sorcery')['usati']==1,a
  print('LIFE CLERIC SORCERER TWO ACTUAL TWINNED HEALS WITH BLESSED HEALER ONCE SAVED',flush=True)
  fresh93('Stregone Chierico · Parola Guaritrice Gemellata a distanza',twin110);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Parola Guaritrice',exact=False).first.click();living.locator('label').filter(has_text=re.compile(r'^Slot da consumare')).locator('select').first.select_option('1');T('spell-metamagic').select_option('twinned');q=T('twinned-healing');first=q.get_by_text('Creatura 1',exact=True).locator('..');second=q.get_by_text('Creatura 2',exact=True).locator('..');first.get_by_role('checkbox',name='Me stesso').check();first.get_by_label('Totale 2d4').fill('5');second.get_by_label('Nome della creatura').fill('Alleato dimostrativo');second.get_by_label('Distanza (m)').fill('19');second.get_by_label('Totale 2d4').fill('6');expect(living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True)).to_be_disabled();second.get_by_label('Distanza (m)').fill('18');expect(T('twinned-healing-preview')).to_contain_text('25 PF complessivi');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();assert a['turno_gioco']['lastTwinnedHealing']['level']==2 and a['turno_gioco']['lastTwinnedHealing']['selfRestored']==16 and a['slot_incantesimi'][1]['usati']==1 and next(r for r in a['risorse_gioco'] if r['id']=='tf:sorcery')['usati']==2 and a['turno_gioco']['bonus'],a
  print('TWINNED HEALING WORD ACTUAL MAX DISTANCE AND UPSLOT TWO POINTS SAVED',flush=True)
  triple={**twin110,'livello':11,'livelli_classi':[{'classe':'Stregone','livello':3,'sottoclasse':''},{'classe':'Chierico','livello':6,'sottoclasse':'Dominio della Vita'},{'classe':'Druido','livello':2,'sottoclasse':'Circolo delle Stelle'}],'dadi_vita':'3d6 + 8d8'}
  fresh93('Stregone Chierico Druido · Calice una volta su cura Gemellata',triple);T('starry-open').click();T('starry-select-chalice').click();T('starry-activate').click();living=twin_cure_ui();living.locator('label').filter(has_text=re.compile(r'^Bersaglio')).locator('select').first.select_option('self');living.get_by_label('Totale 1d8',exact=True).last.fill('5');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();assert int(a['pf_attuali'])==71 and a['turno_gioco']['lastTwinnedHealing']['selfRestored']==13 and a['slot_incantesimi'][0]['usati']==1 and next(r for r in a['risorse_gioco'] if r['id']=='tf:sorcery')['usati']==1,a
  print('STARS DRUID LIFE CLERIC SORCERER TWINNED HEAL AND SINGLE CHALICE EXTRA SAVED',flush=True)
  # Distant touch cure and doubled numerical range. Test the disabled invalid cast and saved state.
  distant111={**twin110,'metamagia_conosciuta':['distant']}
  fresh93('Stregone Chierico · Cura Ferite Distante',distant111);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Cura Ferite',exact=False).first.click();T('spell-metamagic').select_option('distant');living.locator('label').filter(has_text=re.compile(r'^Guarigione')).locator('select').first.select_option('ally');q=T('distant-healing');expect(q).to_contain_text('gittata 9 m');q.get_by_label('Creatura da curare').fill('Alleato distante');q.get_by_label('Distanza effettiva (m)').fill('10');living.get_by_label('Totale 1d8',exact=True).fill('4');cast=living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True);expect(cast).to_be_disabled();q.get_by_label('Distanza effettiva (m)').fill('9');expect(cast).to_be_enabled();cast.click();a=save93();h=a['turno_gioco']['lastDistantHealing'];assert h['distance']==9 and h['range']==9 and h['amount']==10 and int(a['pf_attuali'])==53 and a['slot_incantesimi'][0]['usati']==1,a
  print('DISTANT CURE WOUNDS ACTUAL TOUCH CONVERTED TO 9M AND INVALID RANGE BLOCKED SAVED',flush=True)
  fresh93('Stregone Chierico · Parola Guaritrice Distante',distant111);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Parola Guaritrice',exact=False).first.click();living.locator('label').filter(has_text=re.compile(r'^Slot da consumare')).locator('select').first.select_option('1');T('spell-metamagic').select_option('distant');living.locator('label').filter(has_text=re.compile(r'^Guarigione')).locator('select').first.select_option('ally');q=T('distant-healing');expect(q).to_contain_text('gittata 36 m');q.get_by_label('Creatura da curare').fill('Alleato lontano');q.get_by_label('Distanza effettiva (m)').fill('36');living.get_by_label('Totale 2d4',exact=True).fill('6');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();h=a['turno_gioco']['lastDistantHealing'];assert h['distance']==36 and h['level']==2 and h['amount']==13 and int(a['pf_attuali'])==54 and a['slot_incantesimi'][1]['usati']==1,a
  print('DISTANT HEALING WORD ACTUAL DOUBLED 36M RANGE AND UPSLOT SAVED',flush=True)
  # Twin two actual saves with one shared physical damage roll.
  if not any(r['name']=='Bardo' for r in catalog['classes']):catalog['classes'].append({'name':'Bardo','source':src,'progression':[{'level':1,'label':'Incantesimi'}]})
  whisper112={'id':'reference:fixture-v112-whisper','reference_ids':['fixture-v112-whisper'],'name':'Sussurri Dissonanti','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'Istantanea','concentrazione':'No','gittata':'18 metri','tiro_salvezza':'saggezza','bersagli_massimi':1,'bersagli_solo_creature':True,'bersagli_aumento_slot':False,'tipi_danno':['psichico'],'danno_dadi_verificati':{'count':3,'sides':6,'up':1,'mode':'save','saveSuccess':'half','fixed':0}}}
  flame112={'id':'reference:fixture-v112-flame','reference_ids':['fixture-v112-flame'],'name':'Fiamma Sacra','type':'spell','source':src,'referenceOnly':True,'attributes':{**whisper112['attributes'],'livello':0,'tiro_salvezza':'destrezza','tipi_danno':['radioso'],'danno_dadi_verificati':{'count':1,'sides':8,'up':0,'mode':'save','saveSuccess':'none','fixed':0}}}
  catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name') not in ('Sussurri Dissonanti','Fiamma Sacra')]+[whisper112,flame112];catalog['subclassSpells']=[x for x in catalog['subclassSpells'] if x.get('name') not in ('Sussurri Dissonanti','Fiamma Sacra')];catalog['baseSpellAccess']=[x for x in catalog['baseSpellAccess'] if x.get('name') not in ('Sussurri Dissonanti','Fiamma Sacra')]+[{'name':whisper112['name'],'spellLevel':1,'classes':['bard'],'coreIndexed':True},{'name':flame112['name'],'spellLevel':0,'classes':['cleric'],'coreIndexed':True}]
  bard112={**twin110,'livello':6,'livelli_classi':[{'classe':'Stregone','livello':3,'sottoclasse':''},{'classe':'Bardo','livello':3,'sottoclasse':''}],'dadi_vita':'3d6 + 3d8','car':18,'bonus_competenza':'+3','slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'},{'livello':2,'totale':3,'usati':0,'recupero':'lungo'},{'livello':3,'totale':3,'usati':0,'recupero':'lungo'}],'incantesimi':[{'nome':whisper112['name'],'classe_incantatrice':'bard','livello_incantesimo':1,'reference_id':whisper112['reference_ids'][0]}]}
  def twin_save_ui(spell):
   T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name=spell,exact=False).first.click();T('spell-metamagic').select_option('twinned');q=T('twinned-save-damage');rows=[q.get_by_text('Creatura '+str(i),exact=True).locator('..') for i in [1,2]]
   for i,r in enumerate(rows):
    r.get_by_label('Nome della creatura').fill('Creatura dimostrativa '+str(i+1));r.get_by_label('Distanza (m)').fill('18');r.get_by_label('Primo d20').fill('8' if i==0 else '15');r.get_by_label('Modificatore TS').fill('3' if i==0 else '2')
   return living,q,rows
  fresh93('Stregone Bardo · Sussurri Dissonanti gemellati',bard112);living,q,rows=twin_save_ui('Sussurri Dissonanti');expect(q).to_contain_text('CD 15');rows[1].get_by_label('Distanza (m)').fill('19');cast=living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True);expect(cast).to_be_disabled();rows[1].get_by_label('Distanza (m)').fill('18');q.get_by_label('d6 · 1',exact=True).fill('6');q.get_by_label('d6 · 2',exact=True).fill('3');q.get_by_label('d6 · 3',exact=True).fill('4');expect(T('twinned-save-damage-preview')).to_contain_text('19 danni');cast.click();a=save93();h=a['turno_gioco']['lastTwinnedSaveDamage'];assert h['dc']==15 and [x['damage'] for x in h['targets']]==[13,6] and a['slot_incantesimi'][0]['usati']==1 and next(r for r in a['risorse_gioco'] if r['id']=='tf:sorcery')['usati']==1,a
  print('TWINNED DISSONANT WHISPERS TWO DISTINCT SAVES ONE SHARED DAMAGE ROLL AND FULL/HALF SAVED',flush=True)
  cleric112={**bard112,'livelli_classi':[{'classe':'Stregone','livello':3,'sottoclasse':''},{'classe':'Chierico','livello':3,'sottoclasse':'Dominio della Vita'}],'incantesimi':[{'nome':flame112['name'],'classe_incantatrice':'cleric','livello_incantesimo':0,'reference_id':flame112['reference_ids'][0]}]}
  fresh93('Stregone Chierico · Fiamma Sacra Gemellata',cleric112);living,q,rows=twin_save_ui('Fiamma Sacra');expect(q).to_contain_text('CD 14');q.get_by_label('d8 · 1',exact=True).fill('7');q.get_by_label('d8 · 2',exact=True).fill('8');expect(T('twinned-save-damage-preview')).to_contain_text('15 danni');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();h=a['turno_gioco']['lastTwinnedSaveDamage'];assert h['dc']==14 and [x['damage'] for x in h['targets']]==[15,0] and a['slot_incantesimi'][0]['usati']==0 and next(r for r in a['risorse_gioco'] if r['id']=='tf:sorcery')['usati']==1,a
  print('TWINNED SACRED FLAME USES CHARACTER LEVEL DICE, ACTUAL CLERIC DC, NO SLOT SAVED',flush=True)
  # Fighter/Rogue actual ASI: alternate Battle Master maneuver, no reset of superiority pool.
  if not any(r['name']=='Guerriero' for r in catalog['classes']):catalog['classes'].append({'name':'Guerriero','source':src,'progression':[{'level':4,'label':'Aumento di Caratteristica'}]})
  catalog['subclasses']=[x for x in catalog['subclasses'] if x.get('name')!='Maestro di Battaglia']+[{'name':'Maestro di Battaglia','parent':'Guerriero','source':src,'id':'fixture-v114-bm','progression':[{'level':3,'label':'Superiorità in Combattimento'}]}]
  catalog.setdefault('featureInventory',[]);catalog['featureInventory']=[x for x in catalog['featureInventory'] if x.get('name')!='Versatilità Marziale']+[{'id':'fixture-v114-versatility','name':'Versatilità Marziale','parent':'Guerriero','level':4,'source':{'edition':'2014','title':'Calderone Omnicomprensivo di Tasha','page':43}}]
  bm113={**base,'classe':'Ladro','sottoclasse':'','livello':5,'livelli_classi':[{'classe':'Ladro','livello':2,'sottoclasse':''},{'classe':'Guerriero','livello':3,'sottoclasse':'Maestro di Battaglia'}],'dadi_vita':'2d8 + 3d10','des':16,'bonus_competenza':'+3','privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{'battle-maneuvers':['trip','disarm','rally'],'fighting-styles':['fighter-1:dueling']},'short':False,'long':False},'risorse_gioco':[{'id':'tf:superiority','nome':'Dadi di Superiorità','totale':4,'usati':2,'recupero':'breve'}]}
  fresh93('Ladro 2 Guerriero 3 · Versatilità Marziale manovra',bm113);T('open-level-up').click();T('multiclass-level-choice').select_option('Guerriero');T('ability-advance-mode').select_option('scores');T('ability-advance-first').select_option('des');T('ability-advance-second').select_option('des');page.locator('summary').filter(has_text=re.compile(r'^Versatilità Marziale · manovra')).click();T('martial-maneuver-from').select_option('trip');T('martial-maneuver-to').select_option('precision');T('review-multi-level').click();expect(page.get_by_text('Manovra sostituita:',exact=False)).to_contain_text('Attacco Sbilanciante → Attacco Preciso')
  with page.expect_response(lambda r:r.url.endswith('/api/cards/fixture-card') and r.request.method=='PUT') as saved:T('confirm-multi-level').click()
  a=card['attributes'];assert saved.value.ok and a['privilegi_classe_gioco']['items']['battle-maneuvers']==['precision','disarm','rally'] and a['privilegi_classe_gioco']['items']['battle-asi-replacements']==['4:trip:precision'] and a['privilegi_classe_gioco']['items']['fighting-styles']==['fighter-1:dueling'] and [r['livello'] for r in a['livelli_classi']]==[2,4] and str(a['des'])=='18' and next(r for r in a['risorse_gioco'] if r['id']=='tf:superiority')['usati']==2,a
  print('FIGHTER ROGUE REAL ASI REPLACES MANEUVER, KEEPS OTHER CLASS STYLE AND USED SUPERIORITY DICE SAVED',flush=True)
  # Real medium armor AC/Furtività and heavy armor-master weapon-vs-other incoming damage.
  armor116={**bm113,'livello':6,'livelli_classi':[{'classe':'Guerriero','livello':4,'sottoclasse':'Campione'},{'classe':'Ladro','livello':2,'sottoclasse':''}],'classe':'Guerriero','sottoclasse':'Campione','dadi_vita':'4d10 + 2d8','des':16,'for':16,'punti_ferita':'50','pf_attuali':'50','competenze':['Furtività'],'privilegi_classe_gioco':{'version':1,'active':{},'marks':{},'items':{},'short':False,'long':False},'risorse_gioco':[],'talenti':[{'nome':'Maestro delle Armature Medie'}],'equipaggiamento_attivo':{'armor':{'card_id':'fixture-v116-medium','name':'Mezza Armatura','type':'armor'}}}
  fresh93('Guerriero Ladro · Maestro Armature Medie',armor116);ac=T('character-sheet').locator('header').get_by_text('CA',exact=True).locator('..');ac.get_by_text('18',exact=True).wait_for();page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('skill');page.locator('label').filter(has_text=re.compile(r'^Abilità')).locator('select').first.select_option('Furtività');page.get_by_label('Risultato naturale del d20',exact=True).fill('12');expect(T('check-result')).to_contain_text('d20 12');expect(T('check-result')).to_contain_text('18');assert 'Svantaggio · Armatura indossata' not in page.locator('body').inner_text();print('MEDIUM ARMOR MASTER REAL CA 18 AND STEALTH WITHOUT ARMOR DISADVANTAGE VERIFIED',flush=True)
  heavy116={**armor116,'talenti':[{'nome':'Maestro delle Armature Pesanti'}],'equipaggiamento_attivo':{'armor':{'card_id':'fixture-heavy','name':'Armatura di piastre','type':'armor'}}};fresh93('Guerriero Ladro · Maestro Armature Pesanti',heavy116);ac=T('character-sheet').locator('header').get_by_text('CA',exact=True).locator('..');ac.get_by_text('18',exact=True).wait_for();T('play-amount').fill('10');T('play-damage').click();T('damage-kind').select_option('melee-hit');T('damage-type').select_option('Tagliente');page.get_by_role('checkbox',name='Danno da attacco non magico').check();expect(T('resolved-damage')).to_contain_text('10 danni effettivi');page.get_by_role('checkbox',name='Danno effettivo da un’arma non magica').check();expect(T('resolved-damage')).to_contain_text('7 danni effettivi');T('apply-resolved-damage').click();a=save93();assert int(a['pf_attuali'])==43,a
  print('HEAVY ARMOR MASTER ACTUAL WEAPON DAMAGE ONLY REDUCED BY THREE SAVED',flush=True)
  # Defensive Duelist: held proficient finesse weapon, real attack total, one reaction.
  duel116={**armor116,'classe_armatura':'16','talenti':[{'nome':'Duellante Difensivo'}],'equipaggiamento':['Pugnale'],'equipaggiamento_attivo':{'main':{'card_id':'fixture-v105-dagger','name':'Pugnale','type':'weapon'}}};fresh93('Guerriero Ladro · Duellante Difensivo',duel116);ac=T('character-sheet').locator('header').get_by_text('CA',exact=True).locator('..');ac.get_by_text('16',exact=True).wait_for();T('play-amount').fill('12');T('play-damage').click();T('damage-kind').select_option('melee-hit');T('damage-type').select_option('Tagliente');T('damage-reaction').select_option('defensive-duelist');page.get_by_label('Totale del tiro per colpire').fill('18');expect(T('resolved-damage')).to_contain_text('0 danni effettivi');expect(T('resolved-damage')).to_contain_text('CA 19');T('apply-resolved-damage').click();a=save93();assert int(a['pf_attuali'])==50 and a['turno_gioco']['reaction'],a
  print('DEFENSIVE DUELIST HELD FINESSE WEAPON REAL MELEE ATTACK AC 19 MISSES AND REACTION SAVED',flush=True)
  # Shield Master: actual held shield gives targeted Dex save bonus, shove after Attack, and one reaction against a successful half-damage Dex save.
  shield116={**duel116,'talenti':[{'nome':'Maestro Degli Scudi'}],'equipaggiamento_attivo':{'main':{'card_id':'fixture-v105-dagger','name':'Pugnale','type':'weapon'},'off':{'card_id':'fixture-shield','name':'Scudo','type':'armor'}}};fresh93('Guerriero Ladro · Maestro degli Scudi',shield116);T('character-sheet').locator('header').get_by_text('CA',exact=True).locator('..').get_by_text('18',exact=True).wait_for();page.get_by_text('Prove, tiri salvezza e iniziativa',exact=True).click();page.get_by_label('Tipo di tiro').select_option('save');page.locator('label').filter(has_text=re.compile(r'^Caratteristica')).locator('select').first.select_option('des');page.get_by_label('Bersagli dell’effetto').select_option('self');page.get_by_label('Risultato naturale del d20',exact=True).fill('10');expect(T('check-result')).to_contain_text('Maestro degli Scudi +2')
  atk=T('combat-attack-panel');T('play-attack').click();atk.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option(dagger['id']);atk.get_by_label('Esito del tiro').select_option('hit');atk.get_by_role('button',name='REGISTRA ESITO').click();page.get_by_text('Spingi con lo scudo · azione bonus',exact=True).click();page.get_by_label('Distanza del bersaglio').select_option('1.5');page.get_by_label('Taglia rispetto alla tua').select_option('0');page.get_by_label('Esito della prova contrapposta').select_option('prone');page.get_by_role('button',name='REGISTRA SPINTA').click();expect(page.get_by_text('Bersaglio prono',exact=True)).to_be_visible();T('play-amount').fill('19');T('play-damage').click();T('damage-kind').select_option('dex-success');T('damage-type').select_option('Fuoco');T('damage-reaction').select_option('shield-master');expect(T('resolved-damage')).to_contain_text('0 danni effettivi');T('apply-resolved-damage').click();a=save93();assert int(a['pf_attuali'])==50 and a['turno_gioco']['reaction'] and a['turno_gioco']['bonus'] and a['turno_gioco']['shieldShove']=='prone',a
  print('SHIELD MASTER REAL TARGETED SAVE BONUS, POST-ATTACK SHOVE AND ZERO DAMAGE REACTION SAVED',flush=True)
  # Great Weapon Master and Sharpshooter: actual chosen heavy/ranged weapon, pre-roll tradeoff, bonus action and cover/range conditions.
  axe116={'id':'fixture-v116-axe','name':'Ascia Bipenne','source':src,'category':'guerra_mischia','damageDice':'1d12','damageType':'tagliente','properties':'Pesante, Due Mani','heavy':True,'twoHanded':True};bow116={'id':'fixture-v116-bow','name':'Arco Corto','source':src,'category':'semplice_distanza','damageDice':'1d6','damageType':'perforante','properties':'Munizioni, Due Mani','twoHanded':True};catalog['weapons']=[w for w in catalog['weapons'] if w.get('name') not in ('Ascia Bipenne','Arco Corto')]+[axe116,bow116]
  gwm116={**armor116,'talenti':[{'nome':'Maestro D’Armi Possenti'}],'equipaggiamento':['Ascia Bipenne'],'equipaggiamento_attivo':{}};fresh93('Guerriero Ladro · Maestro d’Armi Possenti',gwm116);atk=T('combat-attack-panel');T('play-attack').click();atk.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option(axe116['id']);atk.get_by_label('Scelta prima del tiro').select_option('great-weapon-master');atk.get_by_label('Esito del tiro').select_option('critical');atk.get_by_role('button',name='REGISTRA ESITO').click();expect(atk.get_by_role('button',name=re.compile('Maestro d.Armi Possenti',re.I))).to_be_visible();atk.get_by_role('button',name=re.compile('Maestro d.Armi Possenti',re.I)).click();atk.get_by_label('Esito del tiro').select_option('hit');atk.get_by_role('button',name='REGISTRA ESITO').click();a=save93();h=a['turno_gioco']['attacks'];assert h[0]['attackModifier']==-5 and h[0]['damageBonus']==10 and h[0]['outcome']=='critical' and a['turno_gioco']['bonus'] and h[1]['channel']=='bonus',a
  print('GREAT WEAPON MASTER REAL HEAVY WEAPON POWER ATTACK AND SINGLE CRITICAL BONUS ATTACK SAVED',flush=True)
  sharp116={**armor116,'talenti':[{'nome':'Tiratore Scelto'}],'equipaggiamento':['Arco Corto'],'equipaggiamento_attivo':{}};fresh93('Guerriero Ladro · Tiratore Scelto',sharp116);atk=T('combat-attack-panel');T('play-attack').click();atk.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option(bow116['id']);atk.get_by_label('Scelta prima del tiro').select_option('sharpshooter');atk.get_by_text('Distanza e copertura',exact=True).click();atk.locator('label').filter(has_text=re.compile(r'^Distanza')).locator('select').first.select_option('long');atk.get_by_label('Copertura del bersaglio').select_option('three-quarters');atk.get_by_role('checkbox',name='Nemico visibile e non incapacitato entro 1,5 m').check();atk.get_by_label('Esito del tiro').select_option('hit');atk.get_by_role('button',name='REGISTRA ESITO').click();a=save93();h=a['turno_gioco']['attacks'][0];assert h['roll']=='disadvantage' and h['attackModifier']==-5 and h['damageBonus']==10 and 'coverBonus' not in h,a
  print('SHARPSHOOTER ACTUAL LONG RANGE AND COVER IGNORED, INDEPENDENT CLOSE ENEMY DISADVANTAGE KEPT SAVED',flush=True)
  # Loading is an actual per-Attack-action limit, not a note. Crossbow Expert removes it for the proficient hand crossbow, with a free hand for its extra shot.
  fighter118=next(r for r in catalog['classes'] if r['name']=='Guerriero');fighter118.setdefault('progression',[]);
  if not any(r['level']==5 and 'attacco extra' in r['label'].lower() for r in fighter118['progression']):fighter118['progression'].append({'level':5,'label':'Attacco Extra'})
  cross118={'id':'fixture-v118-crossbow','name':'Balestra a Mano','source':src,'category':'guerra_distanza','damageDice':'1d6','damageType':'perforante','properties':'Munizioni, Leggera, Ricarica','loading':True,'ammunition':True,'light':True,'twoHanded':False};catalog['weapons']=[w for w in catalog['weapons'] if w.get('name')!='Balestra a Mano']+[cross118]
  crosshero={**armor116,'livello':7,'livelli_classi':[{'classe':'Guerriero','livello':5,'sottoclasse':'Campione'},{'classe':'Ladro','livello':2,'sottoclasse':''}],'dadi_vita':'5d10 + 2d8','talenti':[],'equipaggiamento':['Balestra a Mano'],'equipaggiamento_attivo':{'main':{'card_id':'fixture-v118-crossbow','name':'Balestra a Mano','type':'weapon'}}}
  def cross_shot(a):
   a.locator('label').filter(has_text=re.compile(r'^Arma')).locator('select').first.select_option(cross118['id']);a.get_by_label('Esito del tiro').select_option('hit')
  fresh93('Guerriero Ladro · Ricarica con Attacco Extra',crosshero);atk=T('combat-attack-panel');T('play-attack').click();cross_shot(atk);atk.get_by_role('button',name='REGISTRA ESITO').click();T('play-attack').click();cross_shot(atk);expect(T('weapon-loading-block')).to_contain_text('un solo attacco');expect(atk.get_by_role('button',name='REGISTRA ESITO')).to_be_disabled();a=save93();assert len(a['turno_gioco']['attacks'])==1,a
  print('CROSSBOW LOADING BLOCKS SECOND EXTRA ATTACK WITHOUT FEAT IN REAL UI',flush=True)
  fresh93('Guerriero Ladro · Esperto di Balestre',{**crosshero,'talenti':[{'nome':'Esperto di Balestre'}]});atk=T('combat-attack-panel');T('play-attack').click();cross_shot(atk);atk.get_by_role('button',name='REGISTRA ESITO').click();T('play-attack').click();cross_shot(atk);expect(T('weapon-loading-block')).to_have_count(0);atk.get_by_role('button',name='REGISTRA ESITO').click();atk.get_by_role('button',name=re.compile('ESPERTO DI BALESTRE',re.I)).click();cross_shot(atk);atk.get_by_role('button',name='REGISTRA ESITO').click();a=save93();assert len(a['turno_gioco']['attacks'])==3 and a['turno_gioco']['bonus'] and a['turno_gioco']['attacks'][-1]['channel']=='bonus',a
  print('CROSSBOW EXPERT REAL TWO ATTACKS AND ONE BONUS SHOT WITH FREE HAND SAVED',flush=True)
  # Ranger 20 using a feat cantrip: Foe Slayer changes exactly one actual ray and is shared with the rest of the turn.
  if not any(r['name'] in ('Ranger','Esploratore') for r in catalog['classes']):catalog['classes'].append({'name':'Ranger','source':src,'progression':[{'level':18,'label':'Sensi Ferini'},{'level':20,'label':'Sterminatore di Nemici'}]})
  blast120={'id':'reference:fixture-v120-blast','reference_ids':['fixture-v120-blast'],'name':'Deflagrazione Occulta','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':0,'tempo_lancio':'1 azione','durata':'Istantanea','concentrazione':'No','gittata':'36 m','attacco_incantesimo':'ranged','tipi_danno':['forza'],'danno_dadi_verificati':{'mode':'attack','count':1,'sides':10,'up':0,'fixed':0,'per':'beam'}}};catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name')!='Deflagrazione Occulta']+[blast120];catalog['subclassSpells']=[x for x in catalog['subclassSpells'] if x.get('name')!='Deflagrazione Occulta'];catalog['baseSpellAccess']=[x for x in catalog['baseSpellAccess'] if x.get('name')!='Deflagrazione Occulta']+[{'name':blast120['name'],'spellLevel':0,'classes':['warlock'],'coreIndexed':True}]
  foe120={'classe':'Ranger','sottoclasse':'','livello':20,'regolamento':'2014','for':16,'des':16,'cos':14,'int':16,'sag':18,'car':18,'punti_ferita':'100','pf_attuali':'100','classe_armatura':'15','dadi_vita':'20d10','bonus_competenza':'+6','equipaggiamento':['Pugnale'],'ranger_esplorazione_gioco':{'enemies':[{'type':'undead','races':[],'language':''}],'terrains':[]},'talenti':[{'nome':'Iniziato Alla Magia','automazione':'magic-initiate','classe_talento':'warlock','trucchetti_talento':[{'name':blast120['name'],'id':'fixture-v120-blast','level':0}]}]}
  fresh93('Ranger 20 · Sterminatore di Nemici su Deflagrazione Occulta',foe120);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Deflagrazione Occulta',exact=False).first.click();beam=T('eldritch-beams');beam.get_by_role('checkbox',name='Calcola tutti i raggi effettivi').check();rows=[beam.get_by_text('Raggio '+str(i),exact=True).locator('..') for i in [1,2,3,4]]
  for i,q in enumerate(rows):
   q.get_by_label('Bersaglio',exact=True).fill(['Ghoul dimostrativo','Goblin dimostrativo','Ombra dimostrativa','Lich dimostrativo'][i]);q.get_by_label('Distanza (m)').fill('30');q.get_by_label('CA effettiva del bersaglio').fill('15');q.get_by_label('d20',exact=True).fill(['2','8','1','8'][i])
  r=rows[0].get_by_test_id('foe-slayer');r.locator('summary').click();r.get_by_label('Applica il modificatore').select_option('attack');r.get_by_label('Tipo o razza della creatura').select_option(label='Non morti');rows[0].get_by_label('d10 forza 1').fill('5');rows[1].get_by_label('d10 forza 1').fill('6');rows[3].get_by_label('d10 forza 1').fill('4');expect(T('eldritch-beams-result')).to_contain_text('15');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();h=a['turno_gioco']['lastEldritchBeams'];assert [x['force'] for x in h]==[5,6,0,4] and a['turno_gioco']['lastFoeSlayer']['before']==12 and a['turno_gioco']['lastFoeSlayer']['after']==16 and a['turno_gioco']['lastFoeSlayer']['target']=='Ghoul dimostrativo',a
  print('RANGER 20 REAL FOE SLAYER CHANGES ONE OF FOUR FEAT ELDRITCH RAYS, SHARED TURN EVENT SAVED',flush=True)
  # Stars Druid / Cleric: predeclared Omen modifies the named target's actual save, then the correct damage dice.
  if not any(r['name']=='Circolo delle Stelle' for r in catalog['subclasses']):catalog['subclasses'].append({'name':'Circolo delle Stelle','parent':'Druido','source':src,'progression':[{'level':6,'label':'Presagio Cosmico'}]})
  omen121={**base,'classe':'Druido','sottoclasse':'Circolo delle Stelle','livello':7,'livelli_classi':[{'classe':'Druido','livello':6,'sottoclasse':'Circolo delle Stelle'},{'classe':'Chierico','livello':1,'sottoclasse':''}],'sag':18,'dadi_vita':'7d8','bonus_competenza':'+3','equipaggiamento':['Bastone Ferrato'],'slot_incantesimi':[{'livello':1,'totale':4,'usati':0,'recupero':'lungo'}],'incantesimi':[{'nome':flame112['name'],'classe_incantatrice':'cleric','livello_incantesimo':0,'reference_id':flame112['reference_ids'][0]}]}
  fresh93('Druido Chierico · Presagio Cosmico sul tiro nemico',omen121);o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('3');o.get_by_role('button',name='REGISTRA PRESAGIO').click();o.locator('label').filter(has_text=re.compile(r'^Tiro da modificare')).locator('select').first.select_option('save');o.locator('label').filter(has_text=re.compile(r'^Bersaglio')).locator('select').first.select_option('visible');o.get_by_label('Creatura effettiva visibile').fill('Orco dimostrativo');o.get_by_label('Distanza in metri').fill('6');o.get_by_label('Risultato d6').fill('3');o.get_by_role('checkbox',name='La creatura deve ancora effettuare il tiro.').check();o.get_by_role('button',name='APPLICA PRIMA DEL TIRO').click()
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Fiamma Sacra',exact=False).first.click();q=T('cosmic-omen-save-spell');q.get_by_role('checkbox',name='Presagio Cosmico già dichiarato per Orco dimostrativo').check();cast=living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True);expect(cast).to_be_disabled();q.get_by_label('Totale reale del tiro senza Presagio').fill('16');expect(T('cosmic-omen-save-preview')).to_contain_text('TS 13 / CD 15');living.get_by_text('Calcola danni',exact=False).click();living.get_by_label('d8 · 1',exact=True).fill('7');living.get_by_label('d8 · 2',exact=True).fill('5');expect(T('spell-damage-result')).to_contain_text('12');cast.click();a=save93();assert a['presagio_cosmico_gioco']['last']['applied']=={'via':'table','before':16,'total':13} and a['turno_gioco']['lastSpellDamage']['outcome']=='failure' and a['turno_gioco']['lastSpellDamage']['total']==12 and a['turno_gioco']['reaction'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:cosmic-omen')['usati']==1,a
  print('STARS DRUID CLERIC PREDECLARED ENEMY SAVE OMEN AUTOMATIC OUTCOME AND DAMAGE SAVED',flush=True)
  # Stars Druid actual persistent Moonbeam: original class DC and slot, named external save, reaction already spent.
  moon123={'id':'reference:fixture-v123-moon','reference_ids':['fixture-v123-moon'],'name':'Bagliore Lunare','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':2,'tempo_lancio':'1 azione','durata':'1 minuto','concentrazione':'Sì','gittata':'36 metri','danno_periodico_verificato':{'fixed':0,'count':2,'sides':10,'up':1,'mode':'save','saveSuccess':'half','triggers':['start','enter'],'damageTypes':['radioso'],'save':'costituzione','move':{'action':'action','meters':18,'later':True},'shapechanger':True}}};catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name')!='Bagliore Lunare']+[moon123];catalog['subclassSpells']=[x for x in catalog['subclassSpells'] if x.get('name')!='Bagliore Lunare'];catalog['baseSpellAccess']=[x for x in catalog['baseSpellAccess'] if x.get('name')!='Bagliore Lunare']+[{'name':moon123['name'],'spellLevel':2,'classes':['druid'],'coreIndexed':True}]
  moonhero={**omen121,'slot_incantesimi':[{'livello':2,'totale':3,'usati':0,'recupero':'lungo'},{'livello':3,'totale':3,'usati':0,'recupero':'lungo'}],'incantesimi':[{'nome':moon123['name'],'classe_incantatrice':'druid','livello_incantesimo':2,'reference_id':moon123['reference_ids'][0]}]}
  fresh93('Druido Chierico · Bagliore Lunare e Presagio',moonhero);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Bagliore Lunare',exact=False).first.click();living.get_by_label('Slot da consumare').select_option('1');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click()
  T('play-tab-combat').click();o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('3');o.get_by_role('button',name='REGISTRA PRESAGIO').click();o.locator('label').filter(has_text=re.compile(r'^Tiro da modificare')).locator('select').first.select_option('save');o.locator('label').filter(has_text=re.compile(r'^Bersaglio')).locator('select').first.select_option('visible');o.get_by_label('Creatura effettiva visibile').fill('Orco dimostrativo');o.get_by_label('Distanza in metri').fill('6');o.get_by_label('Risultato d6').fill('3');o.get_by_role('checkbox',name='La creatura deve ancora effettuare il tiro.').check();o.get_by_role('button',name='APPLICA PRIMA DEL TIRO').click()
  T('play-tab-spells').click();living=T('living-cards');summary=living.get_by_text('Danni persistenti',exact=False);summary.click();q=summary.locator('..');q.get_by_label('Evento reale').select_option('start');q.get_by_role('checkbox',name='Presagio Cosmico già dichiarato per Orco dimostrativo').check();expect(q.get_by_label('Creatura soggetta al danno')).to_have_value('Orco dimostrativo');q.get_by_label('Totale reale del tiro senza Presagio').fill('16');expect(T('cosmic-omen-save-preview')).to_contain_text('TS 13 / CD 15');q.get_by_label('d10 · 1',exact=True).fill('3');q.get_by_label('d10 · 2',exact=True).fill('4');q.get_by_label('d10 · 3',exact=True).fill('5');expect(q).to_contain_text('12 danni');q.get_by_role('button',name='REGISTRA DANNO DELL’EFFETTO').click();a=save93();assert a['presagio_cosmico_gioco']['last']['applied']['total']==13 and a['turno_gioco']['periodicDamage'][-1]['total']==12 and a['turno_gioco']['reaction'] and sum(x['usati'] for x in a['slot_incantesimi'])==1,a
  print('STARS DRUID MULTICLASS REAL MOONBEAM PERIODIC OMEN SAVE AND ORIGINAL SLOT SAVED',flush=True)
  # Already declared Omen on a visible attacker: resolve against the sheet's actual CA, no invented damage.
  fresh93('Druido Chierico · Presagio su attacco avversario',{**omen121,'classe_armatura':'13'});o=T('cosmic-omen');o.get_by_label('Risultato d6').fill('3');o.get_by_role('button',name='REGISTRA PRESAGIO').click();o.locator('label').filter(has_text=re.compile(r'^Bersaglio')).locator('select').first.select_option('visible');o.get_by_label('Creatura effettiva visibile').fill('Orco dimostrativo');o.get_by_label('Distanza in metri').fill('6');o.get_by_label('Risultato d6').fill('3');o.get_by_role('checkbox',name='La creatura deve ancora effettuare il tiro.').check();o.get_by_role('button',name='APPLICA PRIMA DEL TIRO').click();q=T('cosmic-omen-incoming');q.locator('summary').click();q.get_by_label('d20 effettivo').fill('10');q.get_by_label('Totale reale prima del Presagio').fill('15');expect(T('cosmic-omen-incoming-result')).to_contain_text('15 → 12 contro CA 13: mancato');q.get_by_role('button',name='REGISTRA ESITO DELL’ATTACCO').click();expect(T('cosmic-omen-last')).to_contain_text('non registrare danni');a=save93();assert a['presagio_cosmico_gioco']['last']['applied']['incoming']=={'natural':10,'ac':13,'criticalThreshold':20,'outcome':'miss'} and a['turno_gioco']['reaction'] and int(a['pf_attuali'])==int(omen121['pf_attuali']),a
  print('STARS DRUID ACTUAL INCOMING ATTACK OMEN MISS AGAINST SHEET AC, NO HP CHANGE SAVED',flush=True)
  # Lucky feat on separate real rays consumes each point exactly once and preserves the third ray.
  lucky127={**base,'classe':'Warlock','sottoclasse':"L’Immondo",'livello':11,'livelli_classi':[{'classe':'Warlock','livello':9,'sottoclasse':"L’Immondo"},{'classe':'Guerriero','livello':2,'sottoclasse':''}],'car':18,'dadi_vita':'9d8 + 2d10','bonus_competenza':'+4','talenti':['Fortunato'],'suppliche_conosciute':['agonizing'],'incantesimi':[{'nome':blast120['name'],'classe_incantatrice':'warlock','livello_incantesimo':0,'reference_id':blast120['reference_ids'][0]}]}
  fresh93('Warlock Guerriero · Fortunato su raggi indipendenti',lucky127);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Deflagrazione Occulta',exact=False).first.click();beam=T('eldritch-beams');beam.get_by_role('checkbox',name='Calcola tutti i raggi effettivi').check();rows=[beam.get_by_text('Raggio '+str(i),exact=True).locator('..') for i in [1,2,3]]
  for i,q in enumerate(rows):
   q.get_by_label('Bersaglio',exact=True).fill(['Orco dimostrativo','Goblin dimostrativo','Ombra dimostrativa'][i]);q.get_by_label('Distanza (m)').fill('30');q.get_by_label('CA effettiva del bersaglio').fill('15');q.get_by_label('d20',exact=True).fill(['15','1','1'][i])
  rows[0].get_by_label('Circostanze del tiro').select_option('disadvantage');rows[0].get_by_label('Secondo d20').fill('2');f=rows[0].get_by_test_id('eldritch-lucky');f.get_by_role('checkbox').check();f.get_by_label('d20 Fortunato').fill('4');f.get_by_label('Dado scelto').select_option('first');rows[0].get_by_label('d10 forza 1').fill('6');f=rows[1].get_by_test_id('eldritch-lucky');f.get_by_role('checkbox').check();f.get_by_label('d20 Fortunato').fill('20');rows[1].get_by_label('d10 forza 1').fill('5');rows[1].get_by_label('d10 forza 2').fill('6');expect(T('eldritch-beams-result')).to_contain_text('25');living.get_by_role('button',name='LANCIA INCANTESIMO',exact=True).click();a=save93();h=a['turno_gioco']['lastEldritchBeams'];assert [r['outcome'] for r in h]==['hit','critical','miss'] and h[0]['lucky']['choice']=='first' and h[1]['lucky']['extra']==20 and 'lucky' not in h[2] and next(r for r in a['risorse_gioco'] if r['id']=='tf:lucky')['usati']==2,a
  print('WARLOCK FIGHTER ACTUAL LUCKY TWO INDEPENDENT RAYS TWO SHARED POINTS THIRD RAY UNCHANGED SAVED',flush=True)
  # Armor of Shadows actual self-only lifecycle: action dismissal, recast replaces and donning real armor ends the effect permanently.
  armor128={'id':'reference:fixture-v128-armor','reference_ids':['fixture-v128-armor'],'name':'Armatura Magica','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'8 ore','concentrazione':'No'}};catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name')!='Armatura Magica']+[armor128];catalog.setdefault('invocationSpells',[]);catalog['invocationSpells']=[x for x in catalog['invocationSpells'] if x.get('name')!='Armatura Magica']+[armor128];catalog.setdefault('invocations',[])
  if not any(r.get('key')=='armor' for r in catalog['invocations']):catalog['invocations'].append({'id':'fixture-v128-inv','key':'armor','name':'Armatura delle Ombre','source':src})
  armorer128={'classe':'Warlock','sottoclasse':"L’Immondo",'livello':5,'regolamento':'2014','for':14,'des':16,'cos':14,'int':12,'sag':14,'car':18,'punti_ferita':'40','pf_attuali':'40','classe_armatura':'13','dadi_vita':'5d8','bonus_competenza':'+3','equipaggiamento':['Armatura di piastre'],'incantesimi':[],'suppliche_conosciute':['armor'],'slot_incantesimi':[{'livello':3,'totale':2,'usati':0,'recupero':'breve'}]}
  fresh93('Warlock · Armatura Ombre',armorer128);T('play-tab-spells').click();living=T('living-cards')
  def armor_cast():
   if living.get_by_role('button',name='GRIMORIO',exact=True).count():living.get_by_role('button',name='GRIMORIO',exact=True).click()
   living.get_by_role('button',name='Armatura Magica',exact=False).first.click();T('invocation-cast').get_by_role('button',name='LANCIA CON ARMATURA DELLE OMBRE (SENZA SLOT)').click()
  armor_cast();dismiss=living.get_by_role('button',name='DISMETTI ARMATURA MAGICA (AZIONE)');expect(dismiss).to_be_disabled();T('play-tab-combat').click();T('turn-next-round').click();T('play-tab-spells').click();expect(dismiss).to_be_enabled();dismiss.click();a=save93();assert a['turno_gioco']['action'] and not any(r.get('invocation_grant')=='armor' for r in a.get('effetti_attivi',[])),a
  T('play-tab-combat').click();T('turn-next-round').click();T('play-tab-spells').click();armor_cast();T('play-tab-combat').click();T('turn-next-round').click();T('play-tab-spells').click();armor_cast();a=save93();assert sum(r.get('invocation_grant')=='armor' for r in a['effetti_attivi'])==1 and a['slot_incantesimi'][0]['usati']==0,a
  T('play-tab-equipment').click();e=T('equipment-play');e.get_by_role('button',name=re.compile('Armeria del personaggio')).click();e.get_by_role('button',name='Armatura: spazio libero',exact=True).click();e.get_by_role('button',name=re.compile('Armatura di piastre')).click();e.get_by_role('button',name='EQUIPAGGIA CARTA').click();a=save93();assert a['equipaggiamento_attivo']['armor']['card_id']=='fixture-heavy' and not any(r.get('invocation_grant')=='armor' for r in a.get('effetti_attivi',[])),a
  e.get_by_role('button',name='Armatura: Armatura di piastre',exact=True).click();e.get_by_role('button',name='RIPONI').click();a=save93();assert 'armor' not in a['equipaggiamento_attivo'] and not any(r.get('invocation_grant')=='armor' for r in a.get('effetti_attivi',[])),a
  print('WARLOCK ACTUAL ARMOR OF SHADOWS DISMISS ACTION NO SLOT SINGLE RECAST AND EQUIPMENT LIFECYCLE SAVED',flush=True)
  # Otherworldly Leap + Monk Step of the Wind: shared movement limit, only one ki point, no spell slot.
  if not any(r['name']=='Monaco' for r in catalog['classes']):catalog['classes'].append({'name':'Monaco','source':src,'progression':[{'level':2,'label':'Ki'}]})
  leap129={'id':'reference:fixture-v129-leap','reference_ids':['fixture-v129-leap'],'name':'Salto','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'1 minuto','concentrazione':'No'}};catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name')!='Salto']+[leap129];catalog.setdefault('invocationSpells',[]);catalog['invocationSpells']=[x for x in catalog['invocationSpells'] if x.get('name')!='Salto']+[leap129]
  if not any(r.get('key')=='leap' for r in catalog['invocations']):catalog['invocations'].append({'id':'fixture-v129-inv','key':'leap','name':'Balzo Ultraterreno','source':src})
  leaphero={**armorer128,'classe':'Warlock','sottoclasse':"L’Immondo",'livello':11,'livelli_classi':[{'classe':'Warlock','livello':9,'sottoclasse':"L’Immondo"},{'classe':'Monaco','livello':2,'sottoclasse':''}],'for':16,'des':16,'sag':16,'dadi_vita':'11d8','bonus_competenza':'+4','equipaggiamento':[],'suppliche_conosciute':['leap'],'slot_incantesimi':[{'livello':5,'totale':2,'usati':0,'recupero':'breve'}]}
  fresh93('Warlock Monaco · Balzo e Passo del Vento',leaphero);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Salto',exact=False).first.click();T('invocation-cast').get_by_role('button',name='LANCIA CON BALZO ULTRATERRENO (SENZA SLOT)').click();T('play-tab-combat').click();page.get_by_text('Movimento e salti',exact=True).click();page.get_by_label('Rincorsa (m)').fill('3');page.get_by_label('Movimento rimasto (m)').fill('24');expect(page.get_by_text('Salto massimo:',exact=False)).to_contain_text('14.4 m');page.get_by_label('Tipo di salto').select_option('high');expect(page.get_by_text('Salto massimo:',exact=False)).to_contain_text('5.4 m');page.get_by_label('Tipo di salto').select_option('long');T('class-open-ki').click();q=T('class-feature-ki');q.get_by_label('Opzione').select_option('Passo del Vento');q.locator('label').filter(has_text=re.compile(r'^Movimento')).locator('select').select_option('dash');T('class-use-ki').click();expect(page.get_by_text('Salto massimo:',exact=False)).to_contain_text('24 m');a=save93();assert a['turno_gioco']['stepWind'] and a['turno_gioco']['bonus'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:ki')['usati']==1 and sum(r['usati'] for r in a['slot_incantesimi'])==0 and next(r for r in a['effetti_attivi'] if r.get('invocation_grant')=='leap')['remaining_rounds']==10,a
  print('WARLOCK MONK REAL LEAP AND STEP OF THE WIND COMBINED WITH MOVEMENT CAP AND ONE KI SAVED',flush=True)
  # Verified movement ledger supplies the jump budget automatically; declared data cannot exceed it.
  autohero={**leaphero,'velocita':'9 m','velocita_base_gioco':{'version':1,'origin':'entered'}}
  fresh93('Warlock Monaco · Movimento e salto automatico',autohero);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Salto',exact=False).first.click();T('invocation-cast').get_by_role('button',name='LANCIA CON BALZO ULTRATERRENO (SENZA SLOT)').click();T('play-tab-combat').click();page.get_by_text('Movimento e salti',exact=True).click();page.get_by_label('Rincorsa (m)').fill('3');expect(page.get_by_text('Salto massimo:',exact=False)).to_have_count(0);page.get_by_label('Distanza sul terreno (m)').fill('3');walk=T('walking-ledger');walk.get_by_role('button',name='REGISTRA TRATTO A PIEDI').click();expect(walk).to_contain_text('rimangono 9 m');expect(T('jump-budget')).to_contain_text('9 m rimasti');expect(page.get_by_text('Salto massimo:',exact=False)).to_contain_text('9 m');page.get_by_label('Movimento rimasto (m)').fill('100');expect(page.get_by_text('Salto massimo:',exact=False)).to_contain_text('9 m');page.get_by_label('Movimento rimasto (m)').fill('');T('class-open-ki').click();q=T('class-feature-ki');q.get_by_label('Opzione').select_option('Passo del Vento');q.locator('label').filter(has_text=re.compile(r'^Movimento')).locator('select').select_option('dash');T('class-use-ki').click();expect(walk).to_contain_text('rimangono 21 m');expect(page.get_by_text('Salto massimo:',exact=False)).to_contain_text('21 m');a=save93();assert a['turno_gioco']['walkingMovement']['cost']==3 and a['turno_gioco']['stepWind'] and next(r for r in a['risorse_gioco'] if r['id']=='tf:ki')['usati']==1,a
  T('turn-next-round').click();expect(page.get_by_label('Rincorsa (m)')).to_have_value('');expect(page.get_by_label('Movimento rimasto (m)')).to_have_value('');expect(walk).to_contain_text('rimangono 12 m');
  print('WARLOCK MONK JUMP AUTO LEDGER CAP NO MANUAL REMAINING AND DASH SAVED',flush=True)
  # Verified self-only invocation clocks follow actual short/long rest and recast, no slot charges.
  clockhero={**leaphero,'suppliche_conosciute':['armor','leap']}
  fresh93('Warlock Monaco · Durata Armatura e Balzo',clockhero);T('play-tab-spells').click();living=T('living-cards');armor_cast();T('play-tab-combat').click();T('turn-next-round').click();T('play-tab-spells').click();living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Salto',exact=False).first.click();T('invocation-cast').get_by_role('button',name='LANCIA CON BALZO ULTRATERRENO (SENZA SLOT)').click();T('play-tab-combat').click();T('turn-next-round').click();T('play-tab-spells').click();living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Salto',exact=False).first.click();T('invocation-cast').get_by_role('button',name='LANCIA CON BALZO ULTRATERRENO (SENZA SLOT)').click();a=save93();assert [(r['invocation_grant'],r['remaining_rounds']) for r in a['effetti_attivi'] if r.get('invocation_grant') in ('armor','leap')]==[('armor',4798),('leap',10)] and sum(r['usati'] for r in a['slot_incantesimi'])==0,a
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click();a=save93();assert [(r['invocation_grant'],r['remaining_rounds']) for r in a['effetti_attivi'] if r.get('invocation_grant') in ('armor','leap')]==[('armor',4198)],a
  T('play-long-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click();a=save93();assert not any(r.get('invocation_grant') in ('armor','leap') for r in a.get('effetti_attivi',[])),a
  print('WARLOCK MONK REAL INVOCATION CLOCKS RECAST ONE EFFECT PLUS SHORT LONG REST EXPIRY SAVED',flush=True)
  # Temporary HP provenance: a real other-class replacement survives the original invocation's expiry.
  if not any(r['name']=='Dominio del Crepuscolo' for r in catalog['subclasses']):catalog['subclasses'].append({'id':'fixture-v134-twilight','name':'Dominio del Crepuscolo','parent':'Chierico','source':src,'progression':[{'level':2,'label':'Santuario del Crepuscolo'}]})
  vigor134={'id':'reference:fixture-v134-vigor','reference_ids':['fixture-v134-vigor'],'name':'Vita Falsata','type':'spell','source':src,'referenceOnly':True,'attributes':{'livello':1,'tempo_lancio':'1 azione','durata':'1 ora','concentrazione':'No'}};catalog['baseSpells']=[x for x in catalog['baseSpells'] if x.get('name')!='Vita Falsata']+[vigor134];catalog.setdefault('invocationSpells',[]);catalog['invocationSpells']=[x for x in catalog['invocationSpells'] if x.get('name')!='Vita Falsata']+[vigor134]
  if not any(r.get('key')=='vigor' for r in catalog['invocations']):catalog['invocations'].append({'id':'fixture-v134-inv','key':'vigor','name':'Vigore Immondo','source':src})
  vigorhero={**armorer128,'classe':'Warlock','sottoclasse':"L’Immondo",'livello':5,'livelli_classi':[{'classe':'Warlock','livello':3,'sottoclasse':"L’Immondo"},{'classe':'Chierico','livello':2,'sottoclasse':'Dominio del Crepuscolo'}],'dadi_vita':'5d8','suppliche_conosciute':['vigor'],'equipaggiamento':[],'slot_incantesimi':[{'livello':1,'totale':3,'usati':0,'recupero':'lungo'},{'livello':2,'totale':2,'usati':0,'recupero':'breve','origine':'tf:pact'}]}
  fresh93('Warlock Chierico · Vigore e Santuario',vigorhero);T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='Vita Falsata',exact=False).first.click();T('invocation-vigor-die').fill('4');T('invocation-cast').get_by_role('button',name='LANCIA CON VIGORE IMMONDO (SENZA SLOT)').click();a=save93();assert int(a['pf_temporanei'])==8 and a['pf_temporanei_effetto_gioco']['id']==next(r['id'] for r in a['effetti_attivi'] if r.get('invocation_grant')=='vigor'),a
  T('play-tab-combat').click();T('turn-next-round').click();q=T('twilight-cleric');q.get_by_text('Santuario del Crepuscolo',exact=True).click();q.get_by_role('button',name=re.compile('ATTIVA SANTUARIO')).click();q.get_by_role('checkbox',name='Fine del turno della creatura').check();q.get_by_label('Risultato d6').fill('1');q.get_by_role('button',name='REGISTRA BENEFICIO').click();a=save93();assert int(a['pf_temporanei'])==3 and a.get('pf_temporanei_effetto_gioco') is None,a
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click();a=save93();assert int(a['pf_temporanei'])==3 and not any(r.get('invocation_grant')=='vigor' for r in a.get('effetti_attivi',[])),a
  T('play-tab-spells').click();living=T('living-cards');living.get_by_role('button',name='GRIMORIO',exact=True).click();living.get_by_role('button',name='Vita Falsata',exact=False).first.click();T('invocation-vigor-die').fill('4');T('invocation-cast').get_by_role('button',name='LANCIA CON VIGORE IMMONDO (SENZA SLOT)').click();a=save93();assert int(a['pf_temporanei'])==8 and a['pf_temporanei_effetto_gioco'],a
  T('play-tab-rest').click();T('play-short-rest').click();page.get_by_role('button',name='CONFERMA RIPOSO').click();a=save93();assert int(a['pf_temporanei'])==0 and a.get('pf_temporanei_effetto_gioco') is None and not any(r.get('invocation_grant')=='vigor' for r in a.get('effetti_attivi',[])),a
  print('WARLOCK CLERIC REAL VIGOR EXPIRES OWN TEMP HP ONLY, TWILIGHT REPLACEMENT SURVIVES SAVED',flush=True)
  assert not errors,errors
  print('PASS: save, detail, rendered card PNG, 4 actual PDF downloads, interactive sheet. No real API writes.',flush=True)
 except Exception:
  page.screenshot(path=str(out/'failure.png'),full_page=True)
  print('ERRORS',errors,'UNKNOWN',unknown,'WRITES',writes,'URL',page.url,'TEXT',page.locator('body').inner_text()[-2400:],flush=True)
  for testid in ('echo-knight-panel','chronurgy-panel','gravity-panel','purple-dragon-panel','battlerager-panel','long-death-panel','arcana-domain-panel','crown-panel','oathbreaker-panel','svirfneblin-panel','svirfneblin-cast','optional-ranger','favored-foe-hit','optional-monk','monk-dedicated-rest','ranger-base-panel','foe-slayer','style-cantrips','style-cantrip-advance','optional-combat-styles','empty-body-monk','return-missile','monk-surface','monk-stunned-targets','eldritch-beams','starry-actual-attack','return-missile','warlock-versatility','warlock-versatility-summary','battle-master-panel','living-cards','combat-attack-panel'):
   if T(testid).count(): print(testid,T(testid).inner_text(),flush=True)
  raise
 finally:browser.close()
