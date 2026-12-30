// The same places appear in both editions of the flight log. These notes
// describe Cologne itself. The stitched views are illustrations, not maps.
type Translation = readonly [de: string, en: string]
interface Place {
  headline: Translation
  text: Translation
  source: string
  url: string
}
export const portraits: readonly Translation[] = [
  [
    'Rund um den Fischmarkt lässt sich noch erahnen, wie eng Köln mit dem Handel auf dem Rhein verbunden war. Wo sich heute Häuser an Groß St. Martin drängen, lag früher eine Insel. Unser Flug reicht über die Altstadt hinaus bis nach Deutz und in die Neustadt-Nord.',
    'The Rhine shaped the Old Town. From the ancient island beneath Great St. Martin to the stalls of the fish market, the city grew around its river trade. Our flight crosses the water to Deutz and reaches as far north as the Colonius in Neustadt-Nord.',
  ],
  [
    'Im Kölner Westen wuchs aus Werkstätten und Fabriken eine eigene Stadt. Die Venloer Straße führt durch dieses alte Industrieviertel. Heute leuchten hier Kinobuchstaben und bunte Hauswände. Unter der Bahn wird getanzt, über den Dächern steht noch immer der Leuchtturm.',
    'Workshops and factories west of Cologne grew into a town of their own. Follow Venloer Straße through the old industrial district and look for cinema lights and painted walls. People dance beneath the railway while a lighthouse watches over the rooftops.',
  ],
  [
    'Am linken Rheinufer südlich der Altstadt wurde früher Fracht umgeschlagen. Jetzt führt ein Spazierweg an alten Speichern, der Marina und den Kranhäusern vorbei. Drehbrücke, Krafthaus und Hafenamt verraten noch heute, wie der Hafen funktionierte.',
    'Just south of the Old Town, cargo once changed hands on the left bank of the Rhine. Today a riverside walk links warehouses, the marina and the Crane Houses. The swing bridge, powerhouse and harbour office still tell you how this port worked.',
  ],
]
export const places: readonly Place[] = [
  {
    headline: ['Fisch gab’s am „Feschmat“', 'Fish at the Feschmat'],
    text: [
      'Der Fischmarkt hieß auf Kölsch „Feschmat“. Im Stapelhaus am Rhein wurden Fische verkauft, haltbar gemacht und für die Weiterreise neu verpackt. Stell dir vor, wie es dort am frühen Morgen gerochen hat!',
      'In Kölsch, the local dialect, the fish market was the Feschmat. Inside the Stapelhaus by the river, traders sold fish, preserved it and packed it up for the next leg of its journey. Imagine the smell at dawn!',
    ],
    source: 'Stadt Köln',
    url: 'https://www.stadt-koeln.de/artikel/71640/index.html',
  },
  {
    headline: ['Ein Rad auf jeder Seite', 'A wheel on either side'],
    text: [
      'Siehst du das Rad an der Seite unseres Schiffchens? Sein großes Vorbild auf dem Rhein, die „Goethe“, fuhr schon 1913. Die beiden Schaufelräder schieben das Wasser nach hinten und das Schiff fährt vorwärts.',
      'See the wheel on the side of our tiny ship? The Goethe, a paddle steamer that entered service on the Rhine in 1913, has one on either side. As the paddles push water backwards, the boat moves forwards.',
    ],
    source: 'Köln-Düsseldorfer',
    url: 'https://www.k-d.com/flotte/rms-goethe/',
  },
  {
    headline: ['Eine Insel unter der Kirche', 'An island under the church'],
    text: [
      'Groß St. Martin steht auf einer ehemaligen Rheininsel. Unter der Kirche findest du sogar Spuren eines römischen Schwimmbeckens. Wo jetzt Gassen sind, floss einst ein Seitenarm des Rheins.',
      'Great St. Martin stands on what was once an island. A branch of the Rhine separated it from Roman Cologne. Beneath the church you can still see traces of a Roman swimming pool.',
    ],
    source: 'Romanische Kirchen Köln',
    url: 'https://www.romanische-kirchen-koeln.de/grosse-kirchen/gross-st-martin/krypta-ausgrabungszone/',
  },
  {
    headline: ['Schlösser über dem Rhein', 'Locks above the Rhine'],
    text: [
      'An der Hohenzollernbrücke hängen Paare kleine Vorhängeschlösser ans Gitter. Zum Brauch gehört, den Schlüssel im Rhein zu versenken. Unser Papierflieger würde wohl einen Knoten ins Garn machen.',
      'Couples fasten padlocks to the railings of Hohenzollern Bridge. Traditionally, the key ends up in the Rhine. Our paper plane would probably tie a knot in its thread.',
    ],
    source: 'KölnTourismus',
    url: 'https://willkommen.koelntourismus.de/sehenswuerdigkeiten/liebesschloesser',
  },
  {
    headline: ['Zweimal Kirmes am Rhein', 'Two fairs on the Rhine'],
    text: [
      'Für die Kirmes geht es ans andere Ufer. Im Frühling und im Herbst wird die Deutzer Werft zum Festplatz. Vom Riesenrad aus kannst du über den Rhein bis zur Altstadt schauen.',
      'Cross the Rhine for the fair. In spring and autumn, rides take over the Deutzer Werft on the opposite bank. From the Ferris wheel you can look back across the water to the Old Town.',
    ],
    source: 'koeln.de',
    url: 'https://www.koeln.de/leben/stadtteile/deutz/',
  },
  {
    headline: ['266 Meter bis zur Spitze', '266 metres to the top'],
    text: [
      'Der schlanke Turm mit dem runden Korb ist der Colonius. Der Fernsehturm in der Neustadt-Nord misst 266 Meter. In unserer kleinen Stadt ist er nur ein paar Stiche vom Dom entfernt.',
      'That slim tower with the round pod is the Colonius. The television tower rises 266 metres above Neustadt-Nord. In our miniature city, only a few stitches separate it from the cathedral.',
    ],
    source: 'koeln.de',
    url: 'https://www.koeln.de/leben/stadtteile/neustadt-nord/',
  },
  {
    headline: ['Eine Seilbahn für die Blumen', 'A cable car for a flower show'],
    text: [
      '1957 fand im Rheinpark die Bundesgartenschau statt. Kurz vor der Eröffnung gingen die Gondeln der Rheinseilbahn auf Fahrt. Für einen Ausflug ins Grüne konnte man plötzlich über den Rhein schweben.',
      'In 1957 the Rheinpark hosted Germany’s national garden show. Just before it opened, the first cable cars took to the air. Suddenly you could float across the Rhine for a day among the flowers.',
    ],
    source: 'KölnTourismus',
    url: 'https://willkommen.koelntourismus.de/terminal/h/sehenswuerdigkeiten/koelner-seilbahn',
  },
  {
    headline: ['11.263 Quadrate aus Glas', '11,263 squares of glass'],
    text: [
      'Unsere Fensterrose ist aus Wolle. Im südlichen Querhaus des echten Doms schimmert ein ganz anderes Muster. Für sein Fenster ließ Gerhard Richter 11.263 Glasquadrate in 72 Farbtönen anordnen. Der Zufall half dabei mit.',
      'Our rose window is made of wool. In the real cathedral’s south transept, Gerhard Richter made a very different pattern. He used chance to help arrange 11,263 glass squares in 72 colours.',
    ],
    source: 'Kölner Dom',
    url: 'https://www.koelner-dom.de/kunstwerke/suedquerhausfenster',
  },
  {
    headline: ['533 Stufen zum Ausblick', '533 steps to the view'],
    text: [
      'Für den Papierflieger ist der Aufstieg leicht. Wer die Aussichtsplattform im Südturm des Doms zu Fuß erreichen will, steigt 533 Stufen hinauf. Oben blickst du aus rund hundert Metern Höhe auf Köln.',
      'It’s an easy climb for a paper plane. On foot, it takes 533 steps to reach the viewing platform in the cathedral’s south tower. From about a hundred metres up, you can trace the Rhine through the city.',
    ],
    source: 'Kölner Dom',
    url: 'https://www.koelner-dom.de/besuchen/turmbesteigung',
  },
  {
    headline: ['Hätz heißt Herz', 'Hätz means heart'],
    text: [
      '„Hätz“ ist das kölsche Wort für Herz. In unserer Stadt hat der Wind den Menschen ihre Herzenswünsche aus den Briefen geweht. Auf dem Flug nach Ehrenfeld wirst du sehen, wo sie gelandet sind.',
      'Hätz is the Kölsch word for heart. In our city a gust of wind blew people’s heartfelt wishes right out of their letters. Fly on to Ehrenfeld and you’ll see where they landed.',
    ],
    source: 'Kölsch-Wörterbuch',
    url: 'https://www.koelsch-woerterbuch.de/haetz-auf-deutsch-488.html',
  },
  {
    headline: ['Ehrenfeld war eine Stadt', 'A town in its own right'],
    text: [
      'Ehrenfeld hatte einmal ein eigenes Rathaus. 1879 bekam der Ort Stadtrechte, schon ein Jahr später stand das Rathaus an der Venloer Straße. Heute ist die Straße eine der Lebensadern des Veedels.',
      'Ehrenfeld once had a town hall of its own. It became a town in 1879, and just a year later the hall stood on Venloer Straße. Today this street still runs right through the life of the neighbourhood.',
    ],
    source: 'Stadt Köln',
    url: 'https://www.stadt-koeln.de/leben-in-koeln/stadtbezirke/ehrenfeld/ehrenfeld-1',
  },
  {
    headline: ['Ein Fisch an der Hauswand', 'A fish on a wall'],
    text: [
      'Unser Schmetterling ist erfunden. Für die Hauswand am Gerhard-Wilczek-Platz hat sich der Künstler El Pez ein anderes Tier ausgesucht. Dort malte er seine breit grinsenden Fische. Sein Name bedeutet auf Spanisch „der Fisch“.',
      'Our butterfly is imaginary. For a wall on Gerhard-Wilczek-Platz, the artist El Pez chose a different creature. He painted his grinning fish there. His name means “the fish” in Spanish.',
    ],
    source: 'KölnTourismus',
    url: 'https://willkommen.koelntourismus.de/terminal/h/sehenswuerdigkeiten/smiling-fish-by-el-pez',
  },
  {
    headline: ['Advent im Hinterhof', 'Advent in the courtyard'],
    text: [
      'Manchmal lohnt sich ein Blick durchs Hoftor. Beim Hofweihnachtsmarkt in der Körnerstraße öffnen Nachbarn ihre privaten Höfe, Gärten und Garageneinfahrten. Hinter jedem Tor wartet ein kleiner Teil des Marktes.',
      'Sometimes it pays to peek through a gate. For the courtyard Christmas market on Körnerstraße, neighbours open up their yards, gardens and driveways. Each gate leads to another little piece of the market.',
    ],
    source: 'koeln.de',
    url: 'https://www.koeln.de/weihnachten/weihnachtsmaerkte-koeln/hofweihnachtsmarkt-in-der-koernerstrasse/',
  },
  {
    headline: ['Tanzen unter den Gleisen', 'Dancing under the tracks'],
    text: [
      'Oben fährt der Zug ein, unten fängt das Konzert an. Der Club Bahnhof Ehrenfeld liegt direkt unter den Bahnbögen. Dort kannst du auch bei einem Poetry-Slam zuhören.',
      'A train pulls in above you as a concert starts below. Club Bahnhof Ehrenfeld sits right under the railway arches. The same space hosts poetry slams and dance nights.',
    ],
    source: 'KölnTourismus',
    url: 'https://www.koelntourismus.de/kunst-kultur/sehenswuerdigkeiten/detail/club-bahnhof-ehrenfeld',
  },
  {
    headline: ['Sport im alten Schwimmbad', 'A gym in a swimming hall'],
    text: [
      '1912 eröffnete das Neptunbad als städtische Badeanstalt. Unter der 13 Meter hohen Decke der ehemaligen Schwimmhalle trainieren heute Menschen an Fitnessgeräten.',
      'The Neptunbad opened as a public bathhouse in 1912. Today you can exercise under the 13-metre ceiling of the old swimming hall. Imagine how a splash would have echoed up there.',
    ],
    source: 'Neptunbad',
    url: 'https://www.neptunbad.de/sports/fitness',
  },
  {
    headline: ['Kino unterm Sternenhimmel', 'Cinema under the stars'],
    text: [
      'Im Sommer wandert die Leinwand in Ehrenfeld nach draußen. Das familiengeführte Cinenova zeigt Filme unter freiem Himmel. Mit etwas Glück sieht man über den Filmstars gleich noch die echten Sterne.',
      'In summer the screen moves outdoors. Ehrenfeld’s family-run Cinenova puts on open-air screenings. With a bit of luck you can see real stars above the film stars.',
    ],
    source: 'Cinenova',
    url: 'https://www.cinenova.de/',
  },
  {
    headline: ['Waggons, Farben und Duft', 'Carriages, paint and perfume'],
    text: [
      'Was kam früher aus den Ehrenfelder Werkhallen? Bei Herbrand entstanden Waggons, bei Herbol Farben und bei Mülhens das berühmte Duftwasser 4711. Wenn du hier spazieren gingst, konntest du manche Fabrik wohl schon von Weitem riechen.',
      'What came out of Ehrenfeld’s workshops? Herbrand made railway carriages, Herbol made paint and Mülhens produced the famous 4711 eau de cologne. A walk past the factories must have been quite an experience for your nose.',
    ],
    source: 'Stadt Köln',
    url: 'https://www.stadt-koeln.de/leben-in-koeln/stadtbezirke/ehrenfeld/ehrenfeld-1',
  },
  {
    headline: ['Licht zwischen Betonschalen', 'Daylight between shells'],
    text: [
      'Schau dir die Kuppel der Zentralmoschee an. Sie besteht aus mehreren gebogenen Betonschalen. Zwischen ihnen sitzen Glasflächen, durch die das Tageslicht in den Gebetsraum fällt.',
      'Look closely at the dome of the Central Mosque. Several curved concrete shells form its outline. Glass fills the gaps between them, letting daylight reach the prayer hall.',
    ],
    source: 'KölnTourismus',
    url: 'https://www.koelntourismus.de/kunst-kultur/sehenswuerdigkeiten/detail/zentralmoschee-koeln',
  },
  {
    headline: ['Ein Leuchtturm ohne Meer', 'A lighthouse far from the sea'],
    text: [
      'Warum braucht Ehrenfeld einen Leuchtturm? Die Elektrofirma Helios ließ ihn 1894 und 1895 bauen, um Leuchtfeuer zu testen und vorzuführen. Dafür reichte ein Fabrikgelände mitten im Binnenland.',
      'Why would Ehrenfeld need a lighthouse? In 1894 and 1895 the electrical company Helios built this tower to test and demonstrate navigation lights. A factory yard far inland suited the job perfectly.',
    ],
    source: 'LVR · KuLaDig',
    url: 'https://www.kuladig.de/Objektansicht/O-43500-20120316-2',
  },
  {
    headline: ['Ein Fest für die Nachbarschaft', 'A street full of neighbours'],
    text: [
      'Ein „Veedel“ ist ein Stadtviertel. Was das in Ehrenfeld bedeutet, zeigt die Körnerstraße mit ihren kleinen Läden und Cafés. Beim Straßenfest treffen sich die Menschen, die sonst auf beiden Seiten der Ladentheke stehen.',
      'Veedel is the local word for neighbourhood. To see what it means here, head to Körnerstraße and its little shops and cafés. The street festival brings people from both sides of the shop counter together.',
    ],
    source: 'KölnTourismus',
    url: 'https://willkommen.koelntourismus.de/terminal/v/sehenswuerdigkeiten/koernerstrasse',
  },
  {
    headline: ['Ein Spaziergang am alten Kai', 'A walk along the old quay'],
    text: [
      'Beim Umbau des Hafens entstand ein langer Weg am Wasser. Heute kannst du vom Nordende des Viertels bis ganz in den Süden am Rhein entlanglaufen. Wo jetzt Cafés stehen, wurde früher Fracht bewegt.',
      'Redeveloping the harbour opened up a riverside walk. You can follow the water from one end of the district to the other. The waterfront that once handled cargo now has cafés along the way.',
    ],
    source: 'Rheinauhafen Köln',
    url: 'https://www.rheinauhafen-koeln.de/rheinauhafen',
  },
  {
    headline: ['Mehr als 140 Liegeplätze', 'Over 140 berths'],
    text: [
      'Mitten im ehemaligen Handelshafen liegen kleine Boote dicht nebeneinander. An den Stegen des KAMC gibt es mehr als 140 Liegeplätze. Auch Gäste können hier anlegen.',
      'Little boats nestle side by side in the old trading port. The pontoons of the local boating club have more than 140 berths. Visiting crews can tie up here too.',
    ],
    source: 'KAMC Köln',
    url: 'https://kamc.koeln/club',
  },
  {
    headline: ['Eine Brücke dreht sich weg', 'A bridge swings aside'],
    text: [
      'Wie kommt ein Boot mit hohem Mast unter der niedrigen Brücke hindurch? Es wartet, bis der Weg zur Seite schwenkt. Die eiserne Drehbrücke an der Hafeneinfahrt ist seit 1896 in Betrieb.',
      'How does a boat with a tall mast pass under a low bridge? It waits for the road to swing out of the way. The iron swing bridge at the harbour entrance first opened in 1896.',
    ],
    source: 'LVR · KuLaDig',
    url: 'https://www.kuladig.de/Objektansicht/O-80228-20131125-4',
  },
  {
    headline: ['Das Geheimnis im Wachturm', 'The secret inside the tower'],
    text: [
      'Der Malakoffturm schützte einst die Hafeneinfahrt. Später zog die Technik für die Drehbrücke in den Turm ein. Die beiden Bauwerke am Wasser gehören also auch hinter den Mauern zusammen.',
      'Malakoff Tower once guarded the harbour entrance. Later it housed the hydraulic machinery that turned the swing bridge. The two landmarks share a connection hidden behind those walls.',
    ],
    source: 'LVR · KuLaDig',
    url: 'https://www.kuladig.de/Objektansicht/O-80227-20131125-3',
  },
  {
    headline: ['Ein Museum aus Fundstücken', 'A museum of rescued treasures'],
    text: [
      'In einer Kölner Schokoladenfabrik entdeckte Hans Imhoff ausrangierte Maschinen, Verpackungen und alte Akten. Er rettete die Fundstücke. Aus der Sammlung wuchs sein Schokoladenmuseum.',
      'At a Cologne chocolate factory, Hans Imhoff spotted discarded machinery, packaging and old records destined for the scrap heap. He rescued them. That collection became the starting point for his chocolate museum.',
    ],
    source: 'Schokoladenmuseum',
    url: 'https://www.schokoladenmuseum.de/das-museum/',
  },
  {
    headline: ['Berggipfel aus Backstein', 'Mountain peaks in brick'],
    text: [
      'Folge mit dem Finger der Dachlinie des ehemaligen Danziger Lagerhauses. Seine Giebel sehen aus wie eine Bergkette. Deshalb trägt der 170 Meter lange Speicher den Spitznamen „Siebengebirge“.',
      'Trace the roofline of the former Danzig warehouse with your finger. Its many gables look like mountain peaks. That’s how this 170-metre building got its nickname, Siebengebirge, after a range of hills along the Rhine.',
    ],
    source: 'Rheinauhafen Köln',
    url: 'https://www.rheinauhafen-koeln.de/architektur/das-siebengebirge',
  },
  {
    headline: ['Wasser hob die Fracht', 'Water lifted the cargo'],
    text: [
      'Im Krafthaus erzeugten Pumpen den Wasserdruck für Kräne und Aufzüge. Einer der stärksten Drehkräne am Hafen hieß „Dicker Herkules“. Er steht heute als Denkmal am Ufer.',
      'Pumps in the old powerhouse provided water pressure for the cranes and lifts. One of the strongest cranes was nicknamed Dicker Herkules, or Big Hercules. It still stands by the river as a monument.',
    ],
    source: 'Rheinauhafen Köln',
    url: 'https://www.rheinauhafen-koeln.de/architektur/das-krafthaus',
  },
  {
    headline: ['Die Bahn fährt in der Mitte', 'Trains down the middle'],
    text: [
      'Seit 1959 verbindet die Severinsbrücke die beiden Rheinufer. Erst beim Umbau von 1979 bis 1981 bekamen die Bahnen eine eigene Trasse in der Mitte der Brücke.',
      'Severin Bridge has linked the banks of the Rhine since 1959. Trams once shared the road with cars. Work between 1979 and 1981 gave the trains a dedicated track down the middle.',
    ],
    source: 'Stadt Köln',
    url: 'https://www.stadt-koeln.de/leben-in-koeln/verkehr/bruecken/severinsbruecke',
  },
  {
    headline: ['Drei Häuser wie Hafenkräne', 'Three houses shaped like cranes'],
    text: [
      'Die drei Kranhäuser erinnern an die Lastenkräne des Hafens. Schau unter den langen Arm eines Hauses. Der schlanke Turm aus Glas, der ihn stützt, ist ein Treppenhaus.',
      'The three Crane Houses borrow their shape from the harbour’s loading cranes. Look underneath one of those long arms. The slender glass tower that supports it is a staircase.',
    ],
    source: 'KölnTourismus',
    url: 'https://www.koelntourismus.de/kunst-kultur/veedel/detail/rheinauhafen',
  },
  {
    headline: ['Die Uhr im Hafenamt', 'The harbour clock'],
    text: [
      'Zwischen den neuen Gebäuden steht das alte Hafenamt mit seinem quadratischen Uhrenturm. Der Backstein seiner Fassade hat zwei Farben. Wenn du das nächste Mal am Kai bist, schau zwischen den Fenstern genau hin.',
      'Among the newer buildings stands the old harbour office with its square clock tower. Two colours of brick make up its façade. Next time you walk along the quay, look closely between the windows.',
    ],
    source: 'Rheinauhafen Köln',
    url: 'https://www.rheinauhafen-koeln.de/architektur/das-hafenamt',
  },
]
