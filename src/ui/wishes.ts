import { levels } from '../game/levels.ts'
type Place = (typeof levels)[number]['id']
type Wish = readonly [sender: string, de: string, en: string]

// Each Old Town landmark shelters one wish. In the later districts,
// the number sewn on a heart is its line in a neighbourhood letter.
const letters: Record<Place, Wish[]> = {
  market: [
    [
      'Mia',
      'Eine Waffel für zwei. Das größte Herz kriegt Oma.',
      'A waffle to share. Gran gets the biggest heart.',
    ],
  ],
  boat: [['Mats', 'Einmal selber auf dem Dampfer hupen!', 'I’d love to blow the ship’s horn just once!']],
  martin: [['Lina', 'Die Glocken noch hören, wenn ich im Bett liege.', 'To hear the bells from my bed.']],
  bridge: [
    [
      'Elif',
      'Dass Papa mich vom Zug aus winken sieht.',
      'I hope Dad looks out of the train and sees me wave.',
    ],
  ],
  wheel: [
    [
      'Ben',
      'Ganz oben kurz anhalten, bis die Lichter angehen.',
      'I wish we could stop at the top until the lights come on.',
    ],
  ],
  tower: [
    [
      'Rosa',
      'Ein Lichtzeichen für meinen Bruder drüben in Deutz!',
      'A flash of light for my brother over in Deutz!',
    ],
  ],
  skyride: [['Lotte', 'Die rote Gondel ganz für uns zwei.', 'The red cable car all to ourselves.']],
  rose: [
    [
      'Nuri',
      'Einen blauen Fleck Mondlicht auf meiner Hand.',
      'A little patch of blue moonlight on my hand.',
    ],
  ],
  spires: [['Ida', 'Ein Stern genau zwischen den beiden Spitzen.', 'A star right between the two spires.']],
  heart: [
    [
      'Oma',
      'Dass Mia mir morgen die Wünsche vorliest.',
      'Tomorrow, I’d like Mia to read the wishes to me.',
    ],
  ],
  venlo: [
    ['Mia', 'Mit Oma Kakao unter der roten Markise!', 'Hot cocoa with Gran under the red awning!'],
    ['Cem', 'Licht im Kiosk bis nach Mitternacht.', 'Lights in the corner shop past midnight.'],
    ['Lotte', 'Einen freien Stuhl für jeden, der kommt.', 'A spare chair for whoever comes by.'],
  ],
  mural: [
    ['Nuri', 'Einen Flügel für die graue Wand.', 'A wing for the grey wall.'],
    ['Ida', 'Einen zweiten, sonst fliegt sie im Kreis!', 'A second wing, or the wall will fly in circles!'],
    ['Ben', 'Die Farben aus meinem Malkasten.', 'All the colours in my paintbox.'],
    ['Fatma', 'Sommer an der Wand, auch im Dezember.', 'Summer on our wall, even in December.'],
  ],
  garden: [
    ['Emil', 'Ein bisschen Schatten über der Bank.', 'A patch of shade over the bench.'],
    ['Rosa', 'Die ersten Blüten am alten Baum.', 'The first blossoms on the old tree.'],
    ['Mats', 'Einen Brunnen für meine Papierschiffe.', 'A fountain for my paper boats.'],
    ['Linh', 'Dass der ganze Hof wieder plätschert.', 'The sound of water in the courtyard again.'],
  ],
  arches: [
    ['Hedi', 'Den kleinen Laden unterm Gleis.', 'The little shop beneath the tracks.'],
    ['Ferdi', 'Ein Echo für meine Mundharmonika.', 'An echo for my harmonica.'],
    ['Ali', 'Einen Fensterplatz im ersten Zug.', 'A window seat on the first train.'],
    ['Anna', 'Dass Papa beim Vorbeifahren winkt.', 'A wave from Dad as he goes past.'],
  ],
  spa: [
    ['Ada', 'Die blauen Kacheln von früher.', 'Those blue tiles I remember.'],
    ['Toni', 'Ein warmes Handtuch auf der Heizung.', 'A warm towel on the radiator.'],
    ['Malik', 'Sonnenflecken auf dem Wasser.', 'Specks of sunshine on the water.'],
    ['Greta', 'Eine ganze Schwimmbahn nur für mich!', 'A whole lane to myself!'],
    ['Ute', 'Einen Abend, an dem die Zeit stillsteht.', 'An evening when time stands still.'],
  ],
  cinema: [
    ['Kiki', 'Den roten Vorhang bis zur Decke.', 'A red curtain right up to the ceiling.'],
    ['Paul', 'Eine Tüte Popcorn für zwei.', 'A bag of popcorn for two.'],
    ['Mara', 'Zwei Plätze in der allerletzten Reihe.', 'Two seats in the very last row.'],
    ['Jakob', 'Den alten Film, bei dem sie immer lacht.', 'The old film that always makes her laugh.'],
  ],
  works: [
    ['Jule', 'Den Geruch von Holz und frischer Farbe.', 'The smell of wood and fresh paint.'],
    ['Erol', 'Eine Werkbank für unsere halben Ideen.', 'A workbench for our half-finished ideas.'],
    ['Suse', 'Omas Webstuhl unter dem großen Fenster.', 'Gran’s loom by the big window.'],
    ['Miro', 'Einen roten Faden bis zur Tür.', 'A red thread all the way to the door.'],
  ],
  mosque: [
    ['Derya', 'Ein Stück Himmel unter der Kuppel.', 'A piece of sky beneath the dome.'],
    ['Yusuf', 'Einen ruhigen Ort mitten im Trubel.', 'A quiet place in the rush of the city.'],
    ['Luise', 'Die Spiegelung des Mondes im Glas.', 'A reflection of the moon in the glass.'],
    ['Elif', 'Zeit für Tee auf dem Platz.', 'Time for tea in the square.'],
    ['Rudi', 'Dass aus Nachbarn Freunde werden.', 'For neighbours to become friends.'],
  ],
  helios: [
    ['Jona', 'Einen Leuchtturm, ganz ohne Meer.', 'A lighthouse, even without the sea.'],
    ['Mo', 'Einen hellen Streifen über den Dächern.', 'A beam of light over the rooftops.'],
    ['Klara', 'Dass er einmal in mein Fenster schaut.', 'Just once, I’d like it to find my window.'],
    ['Lars', 'Licht für die letzte Runde mit dem Hund.', 'Light for the last walk with the dog.'],
    ['Minh', 'Ein Zeichen, dass ich zu Hause bin.', 'A sign that I’m home.'],
  ],
  party: [
    ['Feli', 'Lampions über unserer Straße.', 'Lanterns above our street.'],
    ['Momo', 'Musik bis hinter den Bahndamm.', 'Music all the way past the railway.'],
    ['Iris', 'Einen Tanz mit dem Mann von nebenan.', 'A dance with the man next door.'],
    ['Elli', 'Einmal im Ballon über Ehrenfeld!', 'A balloon ride above Ehrenfeld!'],
    ['Mia', 'Dass sie unser Licht am Hafen sehen.', 'I hope they see our lights from the harbour.'],
  ],
  quay: [
    ['Karl', 'Einen Kaffee mit Blick auf den Rhein.', 'A coffee with a view of the Rhine.'],
    ['Leyla', 'Einen Tisch genau in der Morgensonne.', 'A table right in the morning sun.'],
    ['Tom', 'Einen Platz zum Beinebaumeln.', 'A spot to sit and dangle my feet.'],
    ['Silke', 'Zeit, um Schiffe zu zählen.', 'Time to count the passing boats.'],
  ],
  sail: [
    ['Nora', 'Ein Segel so weiß wie mein Bettlaken.', 'A sail as white as my bedsheet.'],
    ['Oskar', 'Ein bisschen Wind, aber nur von hinten.', 'A little wind, but only from behind.'],
    ['Amir', 'Das Klappern der Leinen am Mast.', 'The tap of ropes against the mast.'],
    ['Svea', 'Noch ein Boot für ein kleines Rennen.', 'One more boat for a little race.'],
  ],
  swing: [
    ['Mika', 'Den Weg hinüber zu meiner Freundin.', 'A way across to see my friend.'],
    ['Leni', 'Eine Brücke, die sich drehen kann.', 'A bridge that swings open.'],
    ['Ole', 'Einen freien Weg für unser Schiff.', 'A clear way through for our boat.'],
    ['Zoe', 'Das Quietschen der alten Zahnräder.', 'The squeak of those old gears.'],
    ['Jo', 'Dass sich beide Ufer wieder treffen.', 'For the two banks to meet again.'],
  ],
  malakoff: [
    ['Jasmin', 'Einen Turm, der auf den Hafen aufpasst.', 'A tower to look after our harbour.'],
    ['Fritz', 'Die roten Steine, warm von der Sonne.', 'Red bricks still warm from the sun.'],
    ['Finn', 'Einen guten Platz zum Verstecken.', 'A really good hiding place.'],
    ['Nele', 'Eine Fahne, die mir den Wind verrät.', 'A flag to show me which way the wind blows.'],
    ['Trude', 'Ein Foto von uns allen vor dem Turm.', 'A photo of us all in front of the tower.'],
  ],
  cocoa: [
    ['Theo', 'Schokoduft bis ans andere Ufer.', 'The smell of chocolate across the river.'],
    ['Sami', 'Eine Waffel unter dem Schokobrunnen.', 'A wafer under the chocolate fountain.'],
    ['Katja', 'Einen Kakaobaum unter Glas.', 'A cocoa tree beneath the glass.'],
    ['Aliya', 'Ein winziges Stück für den Heimweg.', 'A tiny piece for the walk home.'],
    ['Theo', 'Na gut, zwei Stückchen. Eins für dich!', 'All right, two pieces. One for you!'],
  ],
  silos: [
    ['Kim', 'Sieben Giebel zum Abzählen.', 'Seven gables to count.'],
    ['Jan', 'Ein Fenster direkt über dem Fluss.', 'A window right above the river.'],
    ['Ivo', 'Ein Licht in jedem Stockwerk.', 'A light on every floor.'],
    ['Ella', 'Sieben weitere Giebel im Wasser.', 'Seven more gables in the water.'],
    ['Lutz', 'Einen stillen Rhein für mein Foto.', 'A still river for my photograph.'],
  ],
  crane: [
    ['Enno', 'Den Kran, den Opa immer gefahren hat.', 'The crane Grandpa used to work on.'],
    ['Yara', 'Ein langes Seil mit einem Haken.', 'A long rope with a hook.'],
    ['Leo', 'Eine Kiste voller Wolle für Köln.', 'A crate of wool for Cologne.'],
    ['Rita', 'Dass die Fracht trocken ankommt.', 'I hope the cargo stays dry.'],
    ['Enno', 'Einmal oben neben Opa sitzen.', 'Just once, to sit up there with Grandpa.'],
  ],
  severin: [
    ['Sofia', 'Eine grüne Brücke wie auf der Postkarte.', 'A green bridge like the one on my postcard.'],
    ['Remi', 'Saiten wie bei einer riesigen Harfe.', 'Strings like a giant harp.'],
    ['Vera', 'Eine Bahn hinüber nach Deutz.', 'A tram across to Deutz.'],
    ['Can', 'Den Dom aus meinem Fenster sehen.', 'To see the cathedral from my window.'],
    ['Alma', 'Pünktlich zum Abendbrot zu Hause sein.', 'To be home in time for supper.'],
  ],
  cranes: [
    ['Isi', 'Ein Haus, das sich über den Rhein beugt.', 'A house that leans over the Rhine.'],
    ['Noah', 'Eins daneben, damit es nicht allein ist.', 'Another one to keep it company.'],
    ['Isi', 'Und ein drittes für die gute Aussicht!', 'And a third one for the view!'],
    ['Leon', 'Warme Lichter in den großen Fenstern.', 'Warm lights in all those big windows.'],
    ['Zara', 'Ein Dach für unseren Spaziergang.', 'A roof over us on our walk.'],
    ['Pia', 'Drei lange Schatten auf dem Wasser.', 'Three long shadows on the water.'],
  ],
  lantern: [
    ['Mats', 'Ein Licht für mein kleines Papierschiff.', 'A light for my little paper boat.'],
    ['Klara', 'Einen Stern zum Mitnehmen.', 'A star I can take home.'],
    ['Mia', 'Dass Oma das alles vom Fenster sieht.', 'I hope Gran sees it all from her window.'],
    ['Cem', 'Noch eine Laterne für die Nachtschicht.', 'One more lantern for the night shift.'],
    ['Lotte', 'Dass jeder seinen Weg nach Hause findet.', 'For everyone to find their way home.'],
    ['Köln', 'Und für dich immer Rückenwind.', 'And a tailwind for you, wherever you go.'],
  ],
}

export function wishes(index: number, lang: 0 | 1) {
  const id = levels[index].id
  return letters[id].map(([sender, de, en]) => ({
    sender: lang && sender === 'Oma' ? 'Gran' : sender,
    text: lang ? en : de,
  }))
}
