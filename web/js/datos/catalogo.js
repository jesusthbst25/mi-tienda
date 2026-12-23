// Lo que se vende en una bodega peruana: lo que se vio en los estantes de la tienda y lo que suele faltar.
// Cada línea: clave | nombre | k si va por kilo | otras formas de pedirlo. La foto es fotos/<clave>.webp.
// «-» delante de la clave: todavía no hay foto y sale el dibujo.
import { normalizarTexto, calzaBusqueda } from '../logica/precios.js';

const LISTA = `
# verduras | Frutas y verduras
papa | Papa | k
cebolla | Cebolla | k
tomate | Tomate | k
zanahoria | Zanahoria | k
limon | Limón | k
ajo | Ajo | | cabeza
kion | Kion | k | jengibre
culantro | Culantro | | cilantro atado
apio | Apio
pimiento | Pimiento | k | pimenton
aji-amarillo-fresco | Ají amarillo | k | aji verde escabeche
rocoto | Rocoto | k
choclo | Choclo | | maiz mazorca
zapallo | Zapallo | k
camote | Camote | k
yuca | Yuca | k
lechuga | Lechuga
pepino | Pepino | k | pepinillo
beterraga | Beterraga | k | betarraga remolacha
arveja-verde | Arveja verde | k | alverja
brocoli | Brócoli
platano | Plátano | k | platano de seda
platano-maduro | Plátano maduro | k | platano para freir bizcocho
manzana | Manzana | k
pera | Pera | k
mandarina | Mandarina | k
naranja | Naranja | k
uva | Uva | k
fresa | Fresa | k
papaya | Papaya | k
pina | Piña
sandia | Sandía | k
palta | Palta | k | aguacate

# abarrotes | Abarrotes
arroz | Arroz | k
arroz-saco | Arroz Buen Chifa | k
arroz-costeno | Arroz Costeño | | bolsa
arroz-paisana | Arroz Paisana | | bolsa
azucar | Azúcar | k | rubia dulfina
azucar-blanca | Azúcar blanca | k
panela | Panela | | azucar
stevia | Stevia | | endulzante
sal-marina | Sal Marina | | sal de cocina emsal
fideo | Fideo
spaghetti-vittorio | Fettuccini Don Vittorio | | fideo tallarin
spaghetti-molitalia | Tallarín Molitalia | | fideo spaghetti
fideo-nicolini | Tallarín Nicolini | | fideo spaghetti
codito-vittorio | Codito Don Vittorio | | fideo
cabello-angel | Cabello de ángel | | fideo sopa
lasana | Lasaña Molitalia | | fideo
aceite-primor | Aceite Primor
aceite-cocinero | Aceite Cocinero
aceite-alsol | Aceite Alsol
-aceite-cil | Aceite Cil
aceite-oliva | Aceite de oliva
huevo | Huevo
lenteja | Lenteja | k | menestra
garbanzo | Garbanzo | k | menestra
frejol-canario | Frejol canario | k | frijol menestra
frejol-blanco | Frejol blanco | k | frijol menestra
frejol-castilla | Frejol castilla | k | frijol menestra
pallar | Pallar | k | menestra
arveja-partida | Arveja partida | k | alverja menestra
quinua | Quinua | k
trigo | Trigo | k
mote | Mote | k | maiz
maiz-morado | Maíz morado | k | chicha
canchita | Maíz canchita | k | pop corn cancha
harina-blancaflor | Harina Blanca Flor | | preparada
harina-nicolini | Harina Nicolini
harina-favorita | Harina Favorita | | cocinera
semola | Sémola
maicena | Maicena | | almidon maizena
chuno | Chuño | | almidon
galleta-molida | Pan molido | | apanar rallado
polvo-hornear | Polvo de hornear | | royal fleischmann
levadura | Levadura | | fleischmann
mazamorra | Mazamorra morada | | postre negrita
gelatina-negrita | Gelatina Negrita | | postre
gelatina-royal | Gelatina Universal | | postre royal
flan | Flan | | postre
pudin | Pudín | | postre
avena-quaker | Avena Quaker
avena-ositos | Avena 3 Ositos | | tres ositos
avena-catalina | Avena Santa Catalina
siete-semillas | Siete Semillas | | 7 semillas
granola | Granola | | cereal
angel-zuck | Zuck | | cereal angel
angel-copix | Copix | | cereal angel
angel-flakes | Angel Flakes | | cereal hojuelas maiz
chocapic | Chocapic | | cereal
corn-flakes | Corn Flakes | | cereal kellogg hojuelas
ramen-ajinomen | Ajinomen | | sopa instantanea ramen
sopa-maruchan | Sopa Maruchan | | instantanea ramen
sopa-maggi | Sopa Maggi | | sobre crema
pure-papa | Puré de papa | | instantaneo knorr
paneton-gloria | Panetón Gloria
paneton-donofrio | Panetón D'Onofrio
chocoton | Chocotón | | paneton d'onofrio chocolate
paneton-todinno | Panetón Todinno
paneton-sayon | Panetón Sayón
paneton-blancaflor | Panetón Blanca Flor
algarrobina | Algarrobina
miel | Miel de abeja
manjar-nestle | Manjar blanco | | manjarblanco bonle
condensada | Leche condensada
cocoa-winters | Cocoa Winter's | | chocolate polvo
aceituna | Aceitunas | k

# lacteos | Leche y yogurt
gloria-azul | Leche Gloria azul | | tarro grande
gloria-azul-chica | Leche Gloria azul chica | | tarro chico
gloria-light | Leche Gloria light | | roja tarro
gloria-ninos | Leche Gloria niños | | amarilla tarro
gloria-sin-lactosa | Leche Gloria sin lactosa | | celeste tarro
leche-ideal | Leche Ideal | | tarro
leche-pura-vida | Leche Pura Vida | | tarro
leche-laive | Leche Laive | | tarro
leche-laive-lactosa | Leche Laive sin lactosa | | tarro
leche-caja | Leche Gloria en caja
leche-zero-lacto | Leche Zero Lacto en caja
leche-milkito | Leche Milkito | | bolsa
leche-chocolate | Leche chocolatada Gloria
chicolac | Chicolac
leche-almendra | Leche de almendra
leche-polvo | Leche en polvo
yogurt-fresa | Yogurt de fresa 1 L | | yogur grande
yogurt-vainilla | Yogurt de vainilla 1 L | | yogur grande
yogurt-tutti | Yogurt tutti frutti 1 L | | yogur grande
yogurt-personal | Yogurt personal | | yogur chico
yofresh | Yofresh | | yogurt yogur
yogurt-griego | Yogurt griego | | yogur
yogurt-laive | Yogurt Laive | | yogur
yogurt-laive-griego | Yogurt griego Laive | | yogur
yogurt-danlac | Yogurt Danlac | | yogur
yogurt-tigo | Yogurt Tigo | | yogur
actibio | Yogurt Actibio | | yogur
battimix | Battimix morado | | yogurt yogur
battimix-amarillo | Battimix amarillo | | yogurt yogur
crema-leche | Crema de leche Nestlé
crema-leche-gloria | Crema de leche Gloria
mantequilla-gloria | Mantequilla Gloria
mantequilla-laive | Mantequilla Laive
margarina-manty | Margarina Manty
margarina-swis | Margarina Swis
queso | Queso | k | fresco
queso-edam | Queso edam | | bonle
queso-crema | Queso crema Laive
philadelphia | Queso Philadelphia | | crema
queso-rallado | Queso parmesano | | rallado

# embutidos | Embutidos y congelados
hotdog-sanfernando | Hot dog San Fernando | | salchicha
hotdog-segoviana | Hot dog La Segoviana | | salchicha
hotdog-ottokunz | Hot dog Otto Kunz | | salchicha
hotdog-razzeto | Hot dog Razzeto | | salchicha
jamonada | Jamonada
jamon-ingles | Jamón inglés
jamon-pavita | Jamón de pavita
mortadela | Mortadela
chorizo | Chorizo | | parrillero
tocino | Tocino
pate | Paté
hamburguesa | Hamburguesa San Fernando
hamburguesa-redondos | Hamburguesa Redondos
nuggets | Nuggets de pollo
papas-congeladas | Papas para freír | | congeladas mccain
helado | Helado
helado-sublime | Helado Sublime | | paleta donofrio
helado-peziduri | Helado Peziduri | | pote donofrio
hielo | Hielo | | bolsa

# bebidas | Bebidas
inca-kola | Inca Kola grande | | gaseosa
inca-kola-personal | Inca Kola medio litro | | gaseosa chica personal
inca-kola-zero | Inca Kola sin azúcar | | gaseosa zero
coca-cola | Coca-Cola grande | | gaseosa
coca-cola-personal | Coca-Cola personal | | gaseosa chica
coca-cola-zero | Coca-Cola sin azúcar | | gaseosa zero
fanta | Fanta | | gaseosa
fanta-3l | Fanta 3 L | | gaseosa grande
sprite | Sprite | | gaseosa
pepsi | Pepsi | | gaseosa
seven-up | 7UP | | gaseosa seven up
concordia | Concordia | | gaseosa
kris-naranja | KRIS naranja | | gaseosa
kris-limon | KRIS limón | | gaseosa
guarana | Guaraná | | gaseosa
big-cola | Big Cola | | gaseosa
kr-roja | KR roja | | gaseosa kola real fresa
kr-amarilla | KR amarilla | | gaseosa kola real piña
oro | Oro | | gaseosa
schweppes | Schweppes | | gaseosa citrus
evervess | Evervess | | gaseosa ginger ale
san-mateo | Agua San Mateo
cielo | Agua Cielo
san-luis | Agua San Luis
san-luis-gas | Agua San Luis con gas
san-luis-sabor | Agua San Luis sabor
san-carlos | Agua San Carlos
socosani | Agua Socosani
loa | Agua Loa
bidon-agua | Bidón de agua
pulp | Pulp durazno | | jugo
frugos | Frugos | | jugo
gloria-maracuya | Jugo Gloria maracuyá
gloria-naranja | Jugo Gloria naranja
tampico | Tampico | | jugo
citrus-punch | Citrus Punch | | jugo cifrut
cifrut | Cifrut | | jugo
del-valle | Del Valle | | jugo
kero-aloe | Kero aloe
chicha-morada | Chicha morada | | naturale
free-tea | Free Tea | | te helado
powerade | Powerade | | rehidratante
gatorade | Gatorade | | rehidratante
sporade | Sporade | | rehidratante
electrolight | Electrolight | | rehidratante suero
suerox | Suerox | | rehidratante suero
flashlyte | Flashlyte | | rehidratante suero
volt | Volt | | energizante
volt-caja | Volt en caja | | energizante
volt-lata | Volt en lata | | energizante
energy-360 | 360 | | energizante trescientos sesenta
monster | Monster | | energizante
red-bull | Red Bull | | energizante
score | Score | | energizante
pilsen | Cerveza Pilsen
cristal | Cerveza Cristal
cusquena | Cerveza Cusqueña | | negra
cusquena-trigo | Cerveza Cusqueña trigo
golden-beer | Cerveza Golden
corona | Cerveza Corona
heineken | Cerveza Heineken
mikes | Mike's limón
vino | Vino
pisco | Pisco
vodka | Russkaya | | vodka
-ron-cartavio | Ron Cartavio

# panes | Panes
pan | Pan
pan-bimbo | Pan Bimbo blanco | | molde
pan-bimbo-integral | Pan Bimbo integral | | molde
pan-pyc | Pan PYC blanco | | molde
pan-pyc-integral | Pan PYC integral | | molde
pan-union | Pan Unión | | molde
pan-hotdog | Pan de hot dog
pan-pita | Pan pita | | arabe
tortillas | Tortillas | | wraps rapiditas
tostadas | Tostadas
bimboletes | Bimboletes
queque | Queque | | keke bizcocho
magdalenas | Magdalenas | | keke queque
chancay | Chancay | | pan dulce
bizcocho | Bizcocho | | pan camote
gansito | Gansito | | keke queque
pinguinos | Pingüinos | | keke queque

# galletas | Galletas
soda-san-jorge | Soda San Jorge | | galleta
soda-field | Soda Field | | galleta
soda-victoria | Soda V | | galleta victoria
crackel | Crackel | | galleta crackets
ritz | Ritz | | galleta
club-social | Club Social | | galleta
integral-union | Galleta de salvado | | integral
galleta-agua | Agua Line | | galleta de agua
vainilla-field | Vainilla San Jorge | | galleta
marquesitas | Marquesitas | | galleta vainilla
animalitos | Animalitos | | galleta
oreo | Oreo | | galleta
oreo-golden | Oreo golden | | galleta vainilla
oreo-fresa | Oreo vainilla y fresa | | galleta
oreo-tubo | Oreo tubo | | galleta grande
chips-ahoy | Chips Ahoy | | galleta
casino-chocolate | Casino chocolate | | galleta
casino-coco | Casino tres leches | | galleta
casino-morado | Casino morada | | galleta
casino-fresa | Casino fresa tubo | | galleta
casino-menta | Casino menta tubo | | galleta
casino-vainilla | Casino vainilla | | galleta
casino-alfajor | Casino alfajor | | galleta
casino-black | Casino Black | | galleta
morochas | Morochas | | galleta
margarita | Margarita | | galleta
glacitas | Glacitas | | galleta
tentacion-naranja | Tentación naranja | | galleta
tentacion-chocolate | Tentación chocolate | | galleta
tentacion-vainilla | Tentación vainilla | | galleta
tentacion-coco | Tentación coco | | galleta
rellenitas | Rellenitas | | galleta
charada | Charada | | galleta
picaras | Pícaras | | galleta
picaras-fresa | Pícaras fresa | | galleta
chomp | Chomp | | galleta
choco-soda | Choco Soda | | galleta
choco-chips | Choco Chips | | galleta
choco-bum | Choco Bum | | galleta
choco-donuts | Choco Donuts | | galleta
frac | Frac | | galleta
gretel | Gretel | | galleta
nik | Nik | | galleta wafer
wafer-costa | Wafer Costa | | galleta
pokeke | Pokeke
cancun | Cancún

# dulces | Chocolates y dulces
sublime | Sublime | | chocolate clasico
sublime-blanco | Sublime blanco | | chocolate
sublime-almendras | Sublime almendras | | chocolate
sublime-galleta | Sublime galleta | | chocolate
sublime-bombones | Sublime bombones | | chocolate
triangulo | Triángulo | | chocolate
princesa | Princesa | | chocolate
canonazo | Cañonazo | | chocolate
golpe | Golpe | | chocolate
golazo | Golazo | | chocolate
dona-pepa | Doña Pepa | | chocolate
cua-cua | Cua Cua | | chocolate
obsesion | Obsesión | | chocolate
mecano | Mecano | | chocolate
big-ben | Big Ben | | chocolate
bon-o-bon | Bon o Bon | | chocolate bombon
choc-man | Chocman | | chocolate queque keke
vizzio | Vizzio | | chocolate almendra
kinder | Kinder Bueno | | chocolate
snickers | Snickers | | chocolate
kit-kat | Kit Kat | | chocolate
mm | M&M's maní | | chocolate mym lentejas
mm-choco | M&M's chocolate | | mym lentejas
nutella | Nutella | | crema chocolate avellanas
chin-chin | Chin Chin | | chocolate lentejas
chin-chin-mix | Chin Chin mix | | chocolate lentejas
choco-punch | Choco Punch | | chocolate
besos-moza | Beso de Moza | | chocolate
teja | Chocoteja | | teja chocolate
turron | Turrón | | doña pepa
alfajor | Alfajor
barra-cereal | Barra de cereal
marshmallow | Marshmallow | | millows masmelos
trululu | Trululu | | gomitas
gusanos | Gusanos Ambrosoli | | gomitas
frugele | Frugelé | | gomitas
gomas-ambrosoli | Gomitas Ambrosoli | | gomas frutas
globo-pop | Globo Pop | | chupetin
bonbonbum | Bon Bon Bum | | chupetin bombombum
super-acido | Súper Ácido | | chicle
bubbaloo-uva | Bubbaloo uva | | chicle
bubbaloo-fresa | Bubbaloo fresa | | chicle
trident-morado | Trident morado | | chicle
trident-azul | Trident menta | | chicle
trident-verde | Trident hierbabuena | | chicle verde
trident-fresa | Trident fresa | | chicle
trident-sandia | Trident sandía | | chicle
clorets | Clorets | | chicle
chiclets | Chiclets Adams | | chicle
halls-rojo | Halls rojo | | caramelo
halls-negro | Halls negro | | caramelo
halls-verde | Halls verde | | caramelo
halls-miel | Halls miel | | caramelo amarillo limon
halls-azul | Halls azul | | caramelo
mentos | Mentos | | caramelo
tic-tac | Tic Tac | | caramelo
alka | Alka | | caramelo
mentitas | Mentitas | | caramelo
full | Full limón | | caramelo
toffee | Butter Toffees | | caramelo
perita | Perita | | caramelo
ole-ole | Olé Olé | | caramelo

# snacks | Snacks
lays | Lay's clásicas | | papitas
lays-ondas | Lay's Ondas | | papitas
papas-inka | Papas Inka Chips | | papitas
pringles | Pringles | | papitas
pringles-crema | Pringles crema y cebolla | | papitas
doritos | Doritos
cheetos | Cheetos
cheetos-picante | Cheetos picante
cheese-tris | Cheese Tris
cuates | Cuates picante
chizitos | Chizitos
piqueo-snax | Piqueo Snax
tortees | Tor-Tees
takis | Takis
chifles | Chifles | | platanitos
karinto-chifles | Chifles Karinto | | platanitos
camote-chips | Camotitos | | camote chips natuchips
granuts | Granuts Kraks | | mani
karinto | Maní Karinto
mani | Maní salado | | karinto crocante
mani-tubo | Maní en tubo
habas | Habas saladas
canchita-snack | Canchita Inka Corn | | cancha maiz
almendras | Almendras
pasas | Pasas

# conservas | Conservas y salsas
atun-florida | Atún Florida
atun-a1 | Atún A1
atun-iquenita | Atún La Iqueñita
atun-campomar | Atún Campomar
atun-primor | Atún Primor
atun-fanny | Atún Fanny
caballa | Caballa Inca Mar | | filete conserva
caballa-iquenita | Caballa La Iqueñita | | filete conserva
jurel-iquenita | Jurel La Iqueñita | | entero conserva
sardina | Sardinas | | conserva portola
durazno-aconcagua | Durazno Aconcagua | | duraznos en almibar lata
durazno-compass | Durazno Compass | | duraznos en almibar lata
pina-lata | Piña en lata | | almibar rodajas
mermelada-gloria | Mermelada Gloria
mermelada-fanny | Mermelada Fanny
mayonesa-alacena | Mayonesa AlaCena
ketchup | Kétchup AlaCena | | catsup salsa tomate
mostaza | Mostaza AlaCena
tari | Tarí | | crema aji
uchucuta | Uchucuta | | crema aji rocoto
huancaina | Huancaína | | crema aji alacena
rocoto-crema | Crema de rocoto | | aji
aji-amarillo-pasta | Pasta de ají amarillo
aji-panca | Pasta de ají panca
aji-panca-lopesa | Ají panca Lopesa
pomarola | Pomarola | | salsa tomate roja
salsa-vittorio | Salsa roja Don Vittorio | | tomate
tuco-lopesa | Tuco Lopesa
sillao-kikko | Sillao Kikko
ajinosillao | Ajinosillao | | sillao
salsa-inglesa | Salsa inglesa
vinagre-blanco | Vinagre Del Firme
vinagre-bolsa | Vinagre Del Firme 1 L | | bolsa grande
vinagre-tinto | Vinagre tinto Fanny
vinagre-venturo | Vinagre Venturo
aceituna-frasco | Aceitunas en frasco

# sazonadores | Sazonadores e infusiones
-ajinomoto | Aji-no-moto | | ajinomoto glutamato
comino | Comino con pimienta | | sibarita
pimienta | Pimienta
oregano | Orégano
canela | Canela
clavo | Clavo de olor
laurel | Laurel | | hojas
palillo | Palillo | | sibarita
sibarita-panca | Panquita Sibarita | | aji panca
sibarita-amarillo | Amarillín Sibarita | | aji amarillo
sibarita-sazonador | Sazonador Sibarita
ajo-molido | Ajo molido | | ajosiba sibarita
queso-parmesano | Sazonador de tallarín
dona-gusta | Doña Gusta gallina | | caldo cubito
dona-gusta-carne | Doña Gusta carne | | caldo cubito
maggi-cubo | Cubitos Maggi | | caldo cubito
apanar | Apanador Aji-no-mix | | empanizador
vainilla-umsha | Vainilla Umsha | | esencia
vainilla-negrita | Vainilla Negrita | | esencia
te-mccolins | Té McColin's | | infusion filtrante puro
te-canela | Té canela y clavo | | infusion filtrante
manzanilla-mccolins | Manzanilla McColin's | | infusion filtrante
manzanilla-herbi | Manzanilla Herbi | | infusion filtrante
manzanilla | Manzanilla Wawasana | | infusion filtrante
manzanilla-delvalle | Manzanilla Del Valle | | infusion filtrante
anis | Anís McColin's | | infusion filtrante
anis-herbi | Anís Herbi | | infusion filtrante
hierba-luisa | Hierba luisa | | infusion filtrante hierbaluisa
muna | Muña | | infusion filtrante menta
mate-coca | Mate de coca | | infusion filtrante
emoliente | Emoliente
nescafe | Nescafé sobre | | cafe
nescafe-lata | Nescafé lata | | cafe
altomayo | Altomayo sobre | | cafe
cafe-altomayo | Altomayo lata | | cafe
cafe-kirma | Kirma | | cafe
cafe-cafetal | Café Cafetal
ecco | Ecco sobre | | cafe cebada
ecco-lata | Ecco lata | | cafe cebada
milo | Milo sobre
milo-bolsa | Milo bolsa
chocolate-sol | Chocolate Sol del Cusco | | taza
chocolate-sol-lata | Sol del Cusco lata | | chocolate taza
cusco-imperio | Chocolate Cusco Imperio | | taza
zuko-naranja | Zuko naranja | | refresco
zuko-maracuya | Zuko maracuyá | | refresco
zuko-fresa | Zuko fresa | | refresco
zuko-manzana | Zuko manzana | | refresco
zuko-limon | Zuko limón | | refresco
zuko-pina | Zuko piña | | refresco
zuko-te | Zuko té helado | | refresco
tang | Tang | | refresco
negrita-refresco | Refresco Negrita | | chicha morada sobre
umsha-refresco | Refresco Umsha | | sobre

# limpieza | Limpieza
opal | Detergente Opal
ariel | Detergente Ariel
ace | Detergente Ace
bolivar | Detergente Bolívar
marsella | Detergente Marsella
detergente-patito | Detergente Patito
-jabon-bolivar | Jabón Bolívar | | lavar ropa barra
vanish | Vanish | | quitamanchas
suavitel | Suavitel botella | | suavizante
suavitel-sobre | Suavitel sobre | | suavizante
suavitel-bolsa | Suavitel bolsa | | suavizante
downy | Downy | | suavizante
lejia | Lejía | | sapolio cloro
lejia-clorox | Lejía Clorox | | cloro
lavavajilla-liquido | Lavavajilla líquido | | ayudin
sapolio-lava | Lavavajilla Sapolio | | pasta
lava-verde | Lavavajilla Lava verde | | pasta
lava-rosado | Lavavajilla Lava rosado | | pasta
patito | Lavavajilla Patito | | pasta
fibra-verde | Fibra verde Virutex | | esponja
esponja-scotch | Esponja Scotch-Brite | | fibra
esponja-bbo | Esponja BBO
esponja-acero | Esponja de acero | | virulana
guantes | Guantes de limpieza | | jebe
-pano-amarillo | Paño de limpieza | | trapo secador
limpiavidrio | Limpiavidrio
quitagrasa | Sacagrasa Sapolio | | quitagrasa
limpiatodo-sapolio | Limpiatodo Sapolio | | desinfectante pisos
pinesol | Pine-Sol | | desinfectante pisos limpiatodo
cif | Cif crema
lustramuebles | Lustramuebles
ambientador | Ambientador Sapolio
glade | Ambientador Glade
poett | Ambientador Poett
raid | Insecticida Raid | | mata moscas
baygon | Insecticida Baygon | | mata cucarachas
insecticida-sapolio | Insecticida Sapolio | | mata pulgas
escoba | Escoba
recogedor | Recogedor
trapeador | Trapeador
bolsa-basura | Bolsas de basura | | negra
papel-elite | Papel higiénico Elite
papel-suave-naranja | Papel higiénico Suave naranja
papel-suave-negro | Papel higiénico Suave negro
papel-suave-verde | Papel higiénico Suave verde
papel-higienol | Papel higiénico Higienol
papel-paracas | Papel higiénico Paracas
papel-noble | Papel higiénico Noble
papel-higienico-scott | Papel higiénico Scott
papel-scott | Papel toalla Scott
papel-toalla | Papel toalla Elite
servilletas | Servilletas
papel-aluminio | Papel aluminio
film | Film plástico
vasos-descartables | Vasos descartables | | plastico
-platos-descartables | Platos descartables | | plastico
sorbetes | Sorbetes | | cañitas

# aseo | Aseo personal
colgate | Colgate | | pasta dental
dento | Dento | | pasta dental
kolynos | Kolynos | | pasta dental
oral-b | Oral-B | | pasta dental
cepillo-dental | Cepillo dental | | dientes
listerine | Listerine | | enjuague
dove | Jabón Dove
protex | Jabón Protex
palmolive | Jabón Palmolive
camay | Jabón Camay
jabon-lux | Jabón Lux
jabon-lifebuoy | Jabón Lifebuoy
jabon-nivea | Jabón Nivea
-jabon-neko | Jabón Neko
moncler | Jabón Moncler
heno-pravia | Jabón Heno de Pravia
rosas-limon | Jabón Rosas y Limón
jabon-aval | Jabón líquido Aval
hys | Head & Shoulders grande | | shampoo champu hed and sholders
hys-sobre | Head & Shoulders sobre | | shampoo champu hed and sholders
pantene | Pantene grande | | shampoo champu
pantene-sobre | Pantene sobre | | shampoo champu
sedal | Sedal grande | | shampoo champu
sedal-sobre | Sedal sobre | | shampoo champu
elvive | Elvive | | shampoo champu
ballerina | Ballerina | | shampoo champu
savital | Savital | | shampoo champu
johnson | Shampoo Johnson's | | bebe champu
crema-peinar | Crema para peinar | | elvive
nutribela | Nutribela sobre | | crema tratamiento
gel-ego | Gel Ego | | cabello
tinte | Tinte de cabello | | nutrisse
axe | Desodorante Axe
rexona | Desodorante Rexona
old-spice | Desodorante Old Spice
dove-desodorante | Desodorante Dove
speed-stick | Desodorante Speed Stick
lady-speed | Desodorante Lady Speed Stick
nivea-desodorante | Desodorante Nivea
nivea-crema | Crema Nivea
ponds | Crema Pond's
talco | Talco | | portugal
prestobarba | Prestobarba | | gillette afeitar maquina
gillette-espuma | Espuma de afeitar | | gillette
cotonetes | Cotonetes | | hisopos
algodon | Algodón
alcohol | Alcohol
nosotras | Nosotras | | toallas higienicas
nosotras-noche | Nosotras noche | | toallas higienicas
kotex | Kotex | | toallas higienicas
ladysoft | Ladysoft | | toallas higienicas
ladysoft-noche | Ladysoft nocturna | | toallas higienicas noche
always | Always | | toallas higienicas
siempre-libre | Siempre Libre | | toallas higienicas
veesper | Veesper | | toallas higienicas
panal-babysec | Pañal Babysec | | bebe
huggies | Pañal Huggies | | bebe
pampers | Pañal Pampers | | bebe
toallitas-humedas | Toallitas húmedas | | bebe
plenitud | Pañal Plenitud adulto
durex | Preservativos | | condones durex

# otros | Otras cosas
pilas-panasonic | Pilas Panasonic
pilas-duracell | Pilas Duracell
pilas-energizer | Pilas Energizer
foco | Foco | | bombilla led
vela | Vela
fosforos | Fósforos | | cerillos
encendedor | Encendedor | | mechero
carbon | Carbón | | parrilla
cuaderno | Cuaderno
lapicero | Lapicero | | boligrafo
lapiz-mongol | Lápiz Mongol
borrador | Borrador
tajador | Tajador | | sacapuntas
regla | Regla
tijera | Tijera
plumon | Plumones
colores | Colores | | lapices
papel-bond | Hojas bond | | papel a4
cartulina | Cartulina
goma | Goma en barra | | uhu pegamento
goma-liquida | Goma líquida | | pegamento
silicona | Silicona líquida | | pegamento
masking | Cinta masking | | maskintape tape
cinta-scotch | Cinta scotch | | adhesiva
betun | Betún Santiago
shampoo-amigo | Shampoo Amigo para perro | | mascota
-ricocan | Comida para perro | | ricocan mascota
-ricocat | Comida para gato | | ricocat mascota
bolsa | Bolsa
cigarro | Cigarro
marlboro | Cigarros Marlboro
lucky-strike | Cigarros Lucky Strike
pall-mall | Cigarros Pall Mall
`;

function leer(texto) {
  const secciones = [];
  for (const linea of texto.split('\n').map((l) => l.trim()).filter(Boolean)) {
    const [primero, segundo, tercero = '', cuarto = ''] = linea.replace(/^# /, '').split('|').map((p) => p.trim());
    if (linea.startsWith('# ')) secciones.push({ id: primero, nombre: segundo, productos: [] });
    else {
      const conFoto = !primero.startsWith('-');
      secciones.at(-1).productos.push({
        id: conFoto ? primero : primero.slice(1),
        nombre: segundo,
        unidad: tercero === 'k' ? 'kilo' : 'unidad',
        tambien: cuarto,
        conFoto,
      });
    }
  }
  return secciones;
}

export const SECCIONES = leer(LISTA);

const PRODUCTOS = new Map(SECCIONES.flatMap((s) => s.productos).map((p) => [p.id, p]));

/** El producto del catálogo con esa clave, o undefined. */
export const delCatalogo = (id) => PRODUCTOS.get(id);

const porNombre = new Map([...PRODUCTOS.values()].map((p) => [normalizarTexto(p.nombre), p]));

/** El del catálogo que le toca a un producto de la tienda: el que se eligió o el que se llama igual. */
export const suCatalogo = (producto) => delCatalogo(producto.catalogo) ?? porNombre.get(normalizarTexto(producto.nombre));

/** 'fotos/arroz.webp' o null si no hay foto suya. */
export function fotoCatalogo(producto) {
  const suyo = suCatalogo(producto);
  return suyo?.conFoto ? `fotos/${suyo.id}.webp` : null;
}

/** El producto de la tienda que ya salió de esa línea del catálogo, o undefined. */
export const enCatalogo = (delCat, productos) => productos.find((p) => suCatalogo(p) === delCat);

/** 0 se llama justo así («Pan»), 1 lleva las palabras enteras («Pan molido»), 2 solo las contiene («Panela»). */
function lejania(p, q) {
  if (normalizarTexto(p.nombre) === q) return 0;
  const palabras = normalizarTexto(`${p.nombre} ${p.tambien}`).split(' ');
  return q.split(' ').every((palabra) => palabras.includes(palabra)) ? 1 : 2;
}

/** Lo que calza con todas las palabras buscadas, en cualquier orden («leche azul», «gaseosa»), lo más parecido primero. */
export function buscarCatalogo(consulta) {
  const q = normalizarTexto(consulta);
  return [...PRODUCTOS.values()]
    .filter((p) => calzaBusqueda(`${p.nombre} ${p.tambien}`, q))
    .sort((a, b) => lejania(a, q) - lejania(b, q));
}
