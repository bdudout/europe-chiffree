#!/usr/bin/env python3
"""Validate the final static publication, without private research inputs."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import json,re
root=Path(__file__).resolve().parents[1]/'dist'
assert not (root/'data').exists(), 'Research datasets must remain outside the public site'
assert not (root/'assets/img/glyphs').exists(), 'Intermediate glyph crops must remain local'
class Page(HTMLParser):
 def __init__(self):super().__init__();self.ids=[];self.refs=[];self.images=[];self.h1=0
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:self.ids.append(a['id'])
  self.h1+=tag=='h1'
  if tag=='img':assert 'alt' in a;self.images.append(a['src'])
  for key in ['href','src']:
   if a.get(key):self.refs.append(a[key])
pages={}
for file in root.rglob('*.html'):
 p=Page();raw=file.read_text();p.feed(raw)
 assert len(p.ids)==len(set(p.ids)) and p.h1==1,file
 assert not re.search(r'/Users/|localhost:|https?://[^/]*\.chatgpt\.site|appgprj_|\{\{|<details|data-filter=',raw),file
 pages[file.resolve()]=p
# 88 = pages FR/EN/JA + accueil de langue ; les langues ajoutées (it, es, de…) sont partielles et contrôlées à part.
assert sum(1 for f in pages if f.parent.name in ('fr','en','ja'))+1==207  # (+3 : guomindang-1926 FR, EN, JA, 31/12/2026) (+3 : orizaba-1910 FR, EN, JA, 30/12/2026) (+6 : vienne-1735, pekin-1900 FR, EN, JA, 26/12/2026) (+6 : berlin-1687, paris-1801 FR, EN, JA, 25/12/2026) (+12 : explorer, cryptotheque, laboratoire, recherche FR, EN, JA, refonte 24/12/2026) (+9 : gonzaga-1549-1553, genes-1534, linhares-1811 FR, EN, JA, 24/12/2026) (+12 : tabriz-1810, haga-1623-1628, hill-1893, lematin-1895-1897 FR, EN, JA, 24/12/2026) (+3 : paris-1674 FR, EN, JA, 23/12/2026) (+9 : nevers-1590, kasuga-1904, hollande-1672 FR, EN, JA, 23/12/2026) (+3 : tremais-1759 FR, EN, JA, 10/12/2026) (+9 : iskra-1902, nimegue-1677, leticia-1932 FR, EN, JA, 09/12/2026) (+2 : sienne-1500, sedan-1674 FR, 08/12/2026) (+3 : search FR, EN, JA, 07/12/2026) (+3 : carillon-1758 FR, EN, JA, 07/12/2026) (+3 : traite-des-chiffres FR, EN, JA, 04/12/2026) (+3 : suivi-volumes FR, EN, JA, 04/12/2026) (+1 : atlas FR, 03/12/2026) (+3 : rome-1546, courtin-1657, torgau-1632 FR, 03/12/2026) (+1 : sedan-1592 FR, 03/12/2026) +1 : heinsberg-1469 (FR) ; +2 : rome-1646 (FR, EN ; 23/11/2026) ; +3 : petkum-1665 (FR, EN, JA ; 25/11/2026) ; +1 : auschwitz-1944 (FR) ; +6 : saintonge-1726 et sarrebruck-1674 (FR, EN, JA ; 27/11/2026) ; +6 : ferrare-1529, delastelle-1893, taylor-1865 (FR, EN ; 29/11/2026) ; +2 : darmstadt-1865 (FR, EN ; DE à part ; 30/11/2026)
for _l in ('fr','en','de','es','it','pt','nl','da','sv','nb','ja'):
 assert (root/_l/'suivi-volumes.html').exists(), 'Suivi des volumes manquant : '+_l
 # Recherche plein texte (07/12/2026) : page search.html, index léger et index du texte, champ dans l'en-tête de chaque page.
 assert (root/_l/'search.html').exists() and (root/_l/'search-index.json').exists() and (root/_l/'search-body.json').exists(), 'Recherche manquante : '+_l
 _si=json.loads((root/_l/'search-index.json').read_text());assert _si['lang']==_l and len(_si['e'])==len(json.loads((root/_l/'search-body.json').read_text())['b'])>50,('index de recherche',_l)
 assert not re.search(r'/Users/|/private/|🔓',(root/_l/'search-index.json').read_text()+(root/_l/'search-body.json').read_text()),('fuite interne dans l\'index de recherche',_l)
 for _f in (root/_l).glob('*.html'):
  _n=_f.read_text().split('</nav>',1)[0]
  assert re.search(r'<a href="sources\.html"[^>]*>[^<]*</a><a href="suivi-volumes\.html"',_n), ('lien Suivi des volumes absent du menu À propos',_f)
 _m=(root/_l/'suivi-volumes.html').read_text().split('<main',1)[1].split('</main>',1)[0]
 assert not re.search(r'🔓|PR ?#|WAINUT|quarantaine|tokens',re.sub(r'<[^>]+>',' ',_m)), ('fuite interne dans suivi-volumes',_l)
extra=sorted(d.name for d in root.iterdir() if d.is_dir() and d.name not in ('fr','en','ja','assets') and (d/'index.html').exists())
for lang in extra:
 for f in (root/lang).glob('*.html'):
  raw=f.read_text();assert '<html lang="'+lang+'"' in raw and 'data-language-select' in raw,f
  assert not re.search(r'api\.rigsarkivet\.dk|rdigital/dissemination|archivinformationssystem\.at/getimage',raw.split('<main',1)[1].split('</main>',1)[0]) or f.name=='documents.html',f
for lang in ['fr','en','ja']:assert '<img' not in (root/lang/'meteo-urss-1940.html').read_text().split('<main',1)[1].split('</main>',1)[0], 'No JACAR image may be republished (meteo-urss-1940)'
refs=0
for file,page in pages.items():
 for ref in page.refs:
  u=urlsplit(ref)
  if u.scheme or u.netloc:continue
  dest=(file.parent/unquote(u.path)).resolve() if u.path else file
  assert dest.is_relative_to(root.resolve()) and dest.exists(),(file,ref)
  if u.fragment and dest.suffix=='.html':assert unquote(u.fragment) in pages[dest].ids,(file,ref)
  refs+=1
for lang in ['fr','en','ja']:
 docs=(root/lang/'documents.html').read_text();sources=(root/lang/'sources.html').read_text()
 assert docs.count('class="line-scan"')==5 and len(re.findall(r'class="document-section[ "]',docs))>=8
 nav=re.search(r'<nav class="nav".*?</nav>',docs).group()
 assert 'marie-de-medicis.html' in re.search(r'<div class="nav-sub".*?</div>',nav).group() and 'documents.html' in nav and 'methode.html' in nav
 assert 'data-language-select' in docs and 'Satoshi Tomokiyo' in sources and 'Daniel Bourdeau' in sources
 assert '../data/' not in sources
 article=(root/lang/'marie-de-medicis.html').read_text()
 method=(root/lang/'methode.html').read_text()
 assert 'id="synthese"' in article and 'Satoshi Tomokiyo' in article
 lines=''.join(re.findall(r'<section class="source-passage" id="(?:septembre|novembre)-l\d">.*?</section>',docs,re.S));assert lines.count('class="corroborated"')==6, 'Six numerical occurrences must show their updated support'
 assert len(re.findall(r'\[(?:b|c|z|s|de)\?\]',lines))==4, 'Keep the four unresolved September readings visible (November confirmed by G. Lasry, Oct. 2026)'
 assert 'class="inferred"' not in docs, 'These four values are no longer supported solely by context'
 assert all(code+'~' in method for code in ['72','79','86','90'])
 assert all(x in sources for x in ['QUE','RE','SE','TION'])
 assert 'id="ferducci-1532"' in docs and 'Daniel Bourdeau' in docs and 'Türkei I 2-2-19' in docs and 'cyphersolver.com/ferducci1532.html' in docs and 'id="s13"' in sources
 assert 'id="stade-1710"' in docs and 'Rep. 5a Nr. 670' in docs and 'cyphersolver.com/stade1710.html' in docs and 'Public Domain Mark' in docs and 'id="s16"' in sources and 'Riksarkivet' in docs
 assert 'archivinformationssystem.at/getimage' not in docs, 'No ÖStA image may be republished'
 assert 'id="hoeg-1675"' in docs and 'solve/465' in docs and 'kopibog' in docs and 'epid=15553654' in docs and 'id="s465a"' in sources, 'Høeg 1675 card with credits'
 assert 'id="meyercrone-1675"' in docs and 'id="meyercrone-texte"' in docs and 'id="s465c"' in sources, 'Meyercrone 1675 sister record'
 assert 'id="mornay-1593"' in docs and 'solve/371' in docs and 'Daniel Bourdeau' in docs and 'mmoiresetcorre05morn' in docs and 'id="s371"' in sources, 'Duplessis-Mornay 1593 card with credits'
 assert 'id="vilaflor-1663"' in docs and 'cyphersolver.com/vilaflor1663.html' in docs and 'PT/TT/LMP/0002' in docs and 'Daniel Bourdeau' in docs and 'id="s391a"' in sources and 'id="s391b"' in sources, 'Vila Flor 1663 card with credits'
 assert 'rdigital/dissemination' not in docs, 'No ANTT/DigitArq image may be republished'
 assert 'api.rigsarkivet.dk' not in docs, 'No Rigsarkivet image may be republished'
 assert 'id="dana-1783"' in docs and 'targets/dana1783' in docs and 'Daniel Bourdeau' in docs and 'PCC 89' in docs and 'id="s485a"' in sources and 'id="s485b"' in sources, 'Dana 1783 card with credits'
 assert 'id="everett-1825"' in docs and 'targets/everett1825' in docs and 'Daniel Bourdeau' in docs and 'targets/jqa' in docs and 'M31-027-0119' in docs and 'id="everett-pages"' in docs and 'M31-027-0114' in docs and 'id="s638a"' in sources and 'id="s638b"' in sources, 'Everett 1825 card with credits'
 assert 'id="krakow-1663"' in docs and 'cyphersolver.com/wasowicz1662.html' in docs and 'Daniel Bourdeau' in docs and 'AKPot 3227' in docs and 'id="s439a"' in sources and 'id="s439b"' in sources, 'Krakow 1663 card with credits'
 assert 'krakow-1662' not in docs and 'de-crypt.org/decrypt-web/Image' not in docs and 'assets/img/krakow' not in docs, 'No DECODE image may be republished'
 assert 'id="huyson-1547"' in docs and 'cyphersolver.com/huyson1547.html' in docs and 'Daniel Bourdeau' in docs and 'Türkei I 7-2-18' in docs and 'ID=6567149' in docs and 'id="s500a"' in sources and 'id="s500b"' in sources and 'id="s500c"' in sources, 'Huyson 1547 card with credits'
 assert 'id="nisa-1644"' in docs and 'joao1642.html' in docs and 'Daniel Bourdeau' in docs and 'MSLIV/1017' in docs and 'id="s380a"' in sources and 'id="s380b"' in sources, 'Nisa 1644 card with credits'
 assert 'id="crawford-1813"' in docs and 'targets/crawford1813' in docs and 'Daniel Bourdeau' in docs and 'targets/jqa' in docs and 'M34-017-0027' in docs and 'id="s652a"' in sources and 'id="s652b"' in sources, 'Crawford 1813 card with credits'
 # Catalogue Bourdeau (4 Nov 2026): entries read or solved left the open catalogue; their solve/<n>.html pages are gone (404). Link the target page cyphersolver.com/<target>.html, or targets/<target> on GitHub when no write-up exists.
 assert not re.search(r'cyphersolver/solve/(5|391|439|485|498|500|541|543|599|617|626|638|652|724|725|747|751|755|757|826|827|828)\.html',docs+sources), 'Dead Catalogue Bourdeau link (solve/<n>.html of an entry that left the catalogue)'
 home=(root/lang/'index.html').read_text()
 assert re.search(r'<div class="stat"><b>(\d+)</b>',home).group(1)==str(len(re.findall(r'class="document-section[ "]',docs))), 'Home counter must equal the number of document records (one document-section each)'
 assert not re.search(r'Premier déchiffrement à notre connaissance ;|First decipherment to our knowledge;|私たちの知る限り初めての解読。',home), 'Footer must not claim a first decipherment on every page'
 assert 'Dear Mr Dudout' not in sources and 'Best wishes' not in sources
# Gallica (4 Nov 2026): facsimiles kept under Gallica's non-commercial terms; every Gallica image carries « Source gallica.bnf.fr / BnF » next to it.
for file in root.rglob('*.html'):
 raw=file.read_text()
 for m in re.finditer(r'<img [^>]*src="([^"]*(?:letter-3\d|f1[79]-l\d|key-112|sega-1593|raince-1526|traite-des-chiffres)[^"]*)"',raw):
  assert 'gallica.bnf.fr / BnF' in raw[max(0,m.start()-1500):m.end()+1500],('Gallica image without « Source gallica.bnf.fr / BnF »',file,m.group(1))
# ThULB / StA Altenburg (9 Nov 2026): Schönbergische Sammlung Nr. 85 under CC BY 3.0; every image carries the licence and source next to it.
for file in root.rglob('*.html'):
 raw=file.read_text()
 for m in re.finditer(r'<img [^>]*src="([^"]*(?:thumbshirn-1647|schoenberg-1665)[^"]*)"',raw):
  near=raw[max(0,m.start()-200):m.end()+1500]
  assert 'CC BY 3.0' in near and 'Staatsarchiv Altenburg' in near,('ThULB image without CC BY 3.0 credit',file,m.group(1))
# Besançon BM / Mémoire vive (9 Nov 2026): no image or derivative from the library; the Sarmiento page shows only public-domain engravings (MET, Rijksmuseum, CC0).
for lang in ['fr','en','ja']:
 raw=(root/lang/'sarmiento-1639.html').read_text();main=raw.split('<main',1)[1].split('</main>',1)[0]
 assert set(re.findall(r'<img [^>]*src="([^"]+)"',main))<={'../assets/img/sarmiento-1639/cardinal-infant-pontius.jpg','../assets/img/sarmiento-1639/gondomar-passe-1622.jpg','../assets/img/sarmiento-1639/real-biblioteca-ii-2183-f49.webp'},'Only CC0 engravings and the authorised Real Biblioteca image on the Sarmiento page'
 assert 'CC0' in main and 'memoirevive.besancon.fr' in main and 'issues/346' in main,'Sarmiento page credits (Mémoire vive, CC0 engravings, Daniel Bourdeau issue #346)'
# Real Biblioteca de Palacio / Patrimonio Nacional (authorisation RB102/26, signed 18 Nov 2026): only II/2183 f. 49 (Sarmiento page) and II/1850 f. 20 (Coloma article),
# each with the mandatory credit line right under the image, in every language.
RB={'real-biblioteca-ii-2183-f49':'Real Biblioteca de Palacio, Madrid, Patrimonio Nacional, II/2183, f. 49','real-biblioteca-ii-1850-f20':'Real Biblioteca de Palacio, Madrid, Patrimonio Nacional, II/1850, f. 20'}
assert {f.stem for f in root.rglob('*') if re.search(r'real-biblioteca|realbiblioteca|patrimonio',f.name,re.I) and f.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.tif','.tiff'}}<=set(RB),'Only the two authorised Real Biblioteca images'
for file in root.rglob('*.html'):
 raw=file.read_text()
 for m in re.finditer(r'<img [^>]*src="[^"]*(real-biblioteca-[^"/]+)\.webp"',raw):
  assert m.group(1) in RB,('Unauthorised Real Biblioteca image',file,m.group(1))
  assert RB[m.group(1)] in raw[m.end():m.end()+2000].split('</figure>',1)[0],('Real Biblioteca image without its mandatory credit line',file,m.group(1))
assert not [f for f in root.rglob('*') if re.search(r'memoire|besancon|ms209|ms159',f.name,re.I) and f.suffix.lower() in {'.jpg','.jpeg','.png','.webp'}],'No Mémoire vive image in dist'
# AD Charente-Maritime, fonds Boissiran 4 J 1524 (27 Nov 2026): photos taken by a volunteer, private until she AND the AD 17 agree; no image, crop or derivative.
assert not [f for f in root.rglob('*') if re.search(r'boissiran|ad17|saintonge|poussard|cgaunis',f.as_posix(),re.I) and f.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.gif','.tif','.tiff','.pdf','.svg'}],'No AD 17 / Boissiran image in dist'
for file in root.rglob('saintonge-1726.html'):
 main=file.read_text().split('<main',1)[1].split('</main>',1)[0]
 assert '<img' not in main and '<picture' not in main and 'Chaigneau' not in main,('Boissiran page: no image, volunteer not named',file)
# Stadtarchiv Darmstadt 45/57 Nr. 23 (30 Nov 2026): photos by Werner Neidhardt (HfV). On 9 Dec 2026 he allowed their use with the credit line below and Brice approved ONE photo (the right-hand page).
# Nominal whitelist: only that file, and in darmstadt-1865.html only that <img>, with the exact credit line; any other darmstadt/becker/neidhardt/stadta/landsberg image fails.
_darm_ok={'assets/img/darmstadt-1865/statuts-page-droite.jpg'}
_darm_credit='Stadtarchiv Darmstadt, 45/57 (Landsberg) Nr. 23, Aufnahme Werner Neidhardt (HfV)'
assert not [f for f in root.rglob('*') if re.search(r'darmstadt|becker|neidhardt|stadta|landsberg',f.relative_to(root).as_posix(),re.I) and f.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.gif','.tif','.tiff','.pdf','.svg'} and f.relative_to(root).as_posix() not in _darm_ok],'No Stadtarchiv Darmstadt image in dist except the whitelisted photo'
for file in root.rglob('darmstadt-1865.html'):
 main=file.read_text().split('<main',1)[1].split('</main>',1)[0]
 assert '<picture' not in main and '<svg' not in main,('Darmstadt 1865 page: no picture/svg',file)
 _imgs=re.findall(r'<img\b[^>]*>',main)
 assert len(_imgs)<=1 and all('src="../assets/img/darmstadt-1865/statuts-page-droite.jpg"' in i for i in _imgs),('Darmstadt 1865 page: only the whitelisted photo',file)
 if _imgs:assert re.search(r'<figcaption>[^<]*(?:<i>[^<]*</i>[^<]*)*'+re.escape(_darm_credit),main),('Darmstadt 1865 page: credit line missing',file)
for file in root.rglob('*.html'):
 if file.name!='darmstadt-1865.html':assert 'darmstadt-1865/statuts-page-droite.jpg' not in file.read_text(),('Darmstadt photo used outside its article',file)
# Vercors 1944 (2 Dec 2026): SHD sheets shown by the Musée de la résistance en ligne, rights reserved; no image, crop or derivative.
assert not [f for f in root.rglob('*') if re.search(r'vercors|lombard|museedelaresistance|album_photo|4081|4082',f.relative_to(root).as_posix(),re.I) and f.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.gif','.tif','.tiff','.pdf','.svg'}],'No SHD / Vercors image in dist'
for file in root.rglob('vercors-1944.html'):
 main=file.read_text().split('<main',1)[1].split('</main>',1)[0]
 assert '<img' not in main and '<picture' not in main and '<svg' not in main,('Vercors 1944 page: no image',file)
# Pau 1567-1568 (3 Dec 2026): photographs of the Musée national et domaine du château de Pau (B. Lécussan) are private; no image, crop or derivative.
assert not [f for f in root.rglob('*') if re.search(r'pau-1567|chauni|fourquevaux|P\.?65\.27|P\.?67\.52',f.relative_to(root).as_posix(),re.I) and f.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.gif','.tif','.tiff','.pdf','.svg'}],'No Château de Pau image in dist'
for file in root.rglob('pau-1567-1568.html'):
 main=file.read_text().split('<main',1)[1].split('</main>',1)[0]
 assert '<img' not in main and '<picture' not in main and '<svg' not in main,('Pau 1567-1568 page: no image',file)
# Courtin 1657 (3 Dec 2026): Riksarkivet R0003500 images kept private by our rule; no image, crop or derivative.
assert not [f for f in root.rglob('*') if re.search(r'courtin|R0003500',f.relative_to(root).as_posix(),re.I) and f.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.gif','.tif','.tiff','.pdf','.svg'}],'No Riksarkivet R0003500 image in dist'
for file in root.rglob('courtin-1657.html'):
 main=file.read_text().split('<main',1)[1].split('</main>',1)[0]
 assert '<img' not in main and '<picture' not in main and '<svg' not in main,('Courtin 1657 page: no image',file)
# Rome 1546 (3 Dec 2026): Biblioteca Estense images (Autografoteca Campori) are for study only; no image, crop or derivative.
for file in root.rglob('rome-1546.html'):
 main=file.read_text().split('<main',1)[1].split('</main>',1)[0]
 assert '<img' not in main and '<picture' not in main and '<svg' not in main,('Rome 1546 page: no image',file)
# Torgau 1632 (3 Dec 2026): no Riksarkivet image of Grubbe's letter (R0000791) is published (no PROVENANCE record of the licence in the dossier).
assert not [f for f in root.rglob('*') if re.search(r'torgau-1632|grubbe|R0000791',f.relative_to(root).as_posix(),re.I) and f.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.gif','.tif','.tiff','.pdf','.svg'}],'No Torgau 1632 image in dist'
for file in root.rglob('torgau-1632.html'):
 main=file.read_text().split('<main',1)[1].split('</main>',1)[0]
 assert '<img' not in main and '<picture' not in main and '<svg' not in main,('Torgau 1632 page: no image',file)
# Landesarchiv Saarland (Dr D. Schnur, 26 Nov 2026): images publishable with the credit line « Landesarchiv Saarland, Nassau-Saarbrücken II Nr. 4683, fol. … » next to each image.
for file in root.rglob('*.html'):
 raw=file.read_text()
 for m in re.finditer(r'<img [^>]*src="[^"]*sarrebruck-1674/[^"]*"',raw):
  assert 'Landesarchiv Saarland, Nassau-Saarbrücken II Nr. 4683, fol.' in raw[m.end():m.end()+1500].split('</figure>',1)[0],('Landesarchiv Saarland image without its credit line',file)
# Nevers 1590 (BnF), Kasuga 1904 (JACAR), Holland 1672 (Nationaal Archief) (23 Dec 2026): no image.
for name in ('nevers-1590','kasuga-1904','hollande-1672','paris-1674','tabriz-1810','haga-1623-1628','hill-1893','lematin-1895-1897','gonzaga-1549-1553','genes-1534','linhares-1811','berlin-1687','paris-1801','vienne-1735','pekin-1900','orizaba-1910','guomindang-1926'):
 assert len([*root.rglob(name+'.html')])==11,('11 languages expected',name)
 for file in root.rglob(name+'.html'):
  main=file.read_text().split('<main',1)[1].split('</main>',1)[0]
  assert '<img' not in main and '<picture' not in main,('no image',file)
  assert 'Claude' in main,('AI help not stated',file)
# Iskra 1902 and Leticia 1932 (9 Dec 2026): no archive image (printed edition; AGN Colombia images carry no licence, private).
for file in [*root.rglob('iskra-1902.html'),*root.rglob('leticia-1932.html')]:
 main=file.read_text().split('<main',1)[1].split('</main>',1)[0]
 assert '<img' not in main and '<picture' not in main,('Iskra/Leticia page: no image',file)
assert not [f for f in root.rglob('*') if re.search(r'leticia|dataviva|garv|iskra',f.relative_to(root).as_posix(),re.I) and f.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.gif','.tif','.tiff','.pdf','.svg'}],'No AGN/Iskra image in dist'
# Riksarkivet SE/RA/25.3/4/II/7/B (9 Dec 2026): reproduction ordered by Brice Dudout, pre-1910 holding, publishable with the archive named; every image carries « Riksarkivet (Suède), SE/RA/25.3/4/II/7/B » (FR) or the same reference next to it.
for file in root.rglob('*.html'):
 raw=file.read_text()
 for m in re.finditer(r'<img [^>]*src="[^"]*nimegue-1677/[^"]*"',raw):
  assert 'SE/RA/25.3/4/II/7/B' in raw[m.end():m.end()+1500].split('</figure>',1)[0] and 'Riksarkivet' in raw[m.end():m.end()+1500].split('</figure>',1)[0],('Riksarkivet image without its reference',file)
# DECODE terms (29 Oct 2026): images for private research only, never republished; readings from a DECODE record cite DECODE.
import hashlib
reg=Path(__file__).resolve().parent/'decode-images.sha256'
decode_sha={l.split()[0] for l in reg.read_text().splitlines() if l.strip()} if reg.exists() else set()
for img in [f for f in root.rglob('*') if f.suffix.lower() in {'.jpg','.jpeg','.png','.webp','.gif','.tif','.tiff','.pdf'}]:
 assert not re.search(r'decode(?![dr])',img.relative_to(root).as_posix(),re.I),('DECODE image path in dist',img)
 assert hashlib.sha256(img.read_bytes()).hexdigest() not in decode_sha,('DECODE image republished',img)
for file in root.rglob('*.html'):
 raw=file.read_text()
 assert not re.search(r'de-crypt\.org/decrypt-web/(Image|Download|DecodeImage)',raw,re.I),('DECODE image link',file)
 if re.search(r'DECODE\s*(R|n[°o.]\s*)\d+',raw):
  lang_sources=((file.parent/'sources.html') if (file.parent/'sources.html').exists() else root/'en'/'sources.html').read_text()
  assert 'de-crypt.org' in raw or 'de-crypt.org' in lang_sources,('DECODE record used without citing DECODE',file)
# Refonte (24/12/2026) : pages nouvelles dans les 11 langues, étape refonte.py appliquée partout, page retirée absente, exports cohérents.
assert not [f for f in root.rglob('*.html') if 'coloma' in f.name.lower()] and not [f for f in root.rglob('*.html') if re.search(r'coloma-1622',f.read_text())],'La page coloma-1622 est retirée'
_cat=json.loads((root/'assets/data/catalogue.json').read_text())['entrees'];assert len({x['id'] for x in _cat})==len(_cat)
for _l in ('fr','en','de','es','it','pt','nl','da','sv','nb','ja'):
 for _p in ('explorer','cryptotheque','laboratoire','recherche'):assert (root/_l/(_p+'.html')).exists(),('page de la refonte manquante',_l,_p)
 for _f in (root/_l).glob('*.html'):
  _r=_f.read_text();assert _r.count('<!--rf:menu-->')==1 and _r.count('<!--rf:tete-->')==1 and _r.count('rel="canonical"')==1,('relancer tools/refonte.py',_f)
 _ex=(root/_l/'explorer.html').read_text();assert _ex.count('<li class="rf-e"')==sum(_l in x['titres'] for x in _cat),('catalogue incomplet : relancer tools/refonte.py',_l)
 for _f in (root/_l).glob('*-1[0-9][0-9][0-9]*.html'):assert 'href="'+_f.name+'"' in _ex,('dossier absent du catalogue : relancer tools/refonte.py',_f)
print(json.dumps({'pages':len(pages),'languages':3+len(extra),'localReferences':refs,'publication':'final pages and images only'}))
