# Prüfprotokoll · Einmal Licht an, Köln · 12.0

Am 29. und 30. Dezember 2026 unter macOS auf einem Apple M4 Max geprüft. Die Ergebnisse beziehen sich auf den lokalen Produktionsbuild und die eigenständige HTML-Datei. Frühere Messungen sind jeweils als solche gekennzeichnet. Die mobilen Browserprofile simulieren die genannten Displaygrößen und Eingaben.

## Mias Brief und der erste Flug

`npm run test:story` hat im lokalen Produktionsbuild und in der HTML-Datei jeweils Chromium und WebKit geprüft. Der Durchlauf verwendet die echten Bedienelemente und die Uhr des Spiels.

* Beim ersten Öffnen ohne Reise lief die Geschichte automatisch. Die elf Sätze dauern mit Stimmen einschließlich der Reaktionen 58 Sekunden. Für den Wechsel zum ersten Rätsel kommen rund 1,2 Sekunden hinzu. Eine Runde wird erst beim Übergang zum Fischmarkt angelegt.
* Ohne Sprachausgabe läuft die Szene in 104,8 Sekunden. Jede Sprechblase ist dann einschließlich der Blenden mindestens 6,5 Sekunden zu sehen. Der Test begrenzt das Lesetempo in beiden Sprachen auf höchstens 6,75 Zeichen pro Sekunde und reserviert 0,6 Sekunden für die Blenden. Bei später Freigabe wechselt das Spiel erst mit dem nächsten vollständig hörbaren Satz zum gesprochenen Tempo.
* Die 3D-Tests tasten die Wunschpost mit 30 Schritten je Sekunde in fünf Fenstergrößen ab. Sie vergleichen die Hüllkörper der fünf sichtbaren Herzen mit Brief, Umschlag und den benachbarten Herzen. Während der Lesezeit müssen alle fünf auch in der Projektion frei stehen. Beim Fischmarkt prüfen sie den Abstand des Herzens zum fertigen Flieger. Ein zusätzlicher Durchlauf mit zwölf Bildausschnitten und 60 Schritten pro Sekunde fand keine Überschneidungen. In 18 Bildformaten wurden Augen und Mund der Figuren mit den Umrissen von Brief, Herzen und Papier verglichen. Nach Anpassung der Flugbahnen blieben die Gesichter in diesen Stichproben frei.
* Beim Gespräch bewegen sich unter anderem die Gesichter, der Dampf über dem Kakao und die Kamera. Der Browser vergleicht während jeder der elf Einblendungen zwei Ausschnitte des 3D-Bildes. Bei laufender Animation änderten sie sich. Eine zweite Prüfung verglich im deutschen Mitschnitt 328 Bildpaare im Abstand von jeweils einer halben Sekunde. Der Ausschnitt der 3D-Szene lag unterhalb der Sprechblasen. Auch im ruhigsten Paar änderten sich über 23 % der Bildpunkte um mindestens vier Graustufen. Die Pausentaste hielt das Bild unverändert. Bei reduzierter Bewegung läuft die Geschichte automatisch mit Standbildern. Pfeiltasten und Eingabe blättern das Intro nicht weiter.
* Überspringen mit Esc oder per Touch und ein Neuladen während der Geschichte führten zum Titelbild. Dort ließ sich die Geschichte wiederholen. Auch eine alte Reise ohne Intro-Markierung führte direkt zum Titelbild.
* Ein Test mit zwei Tabs startete den ersten Flug im zweiten Tab. Nach dem Intro zeigte der erste Tab das Titelbild und übernahm beim Fortsetzen den bereits gesetzten Stich.
* Beim Wiederholen aus der Pause kehrte das Spiel über die Geschichte in der Anleitung zur selben Partie zurück. Die Pause stoppte die Animation. Beim Drehen des Geräts blieben Pausieren und Beenden erreichbar. Auf der unteren Bildhälfte befinden sich keine Transporttasten mehr.
* In Version 8 zeigte ein Bildvergleich nach elf Stichen beim ersten Wiederholen leicht veränderte Fensterfarben und Baumformen. Die Erzeugung dieser Details beginnt jetzt bei jedem Aufbau mit denselben Startwerten. Im erneuten Vergleich waren die Bilder vor und nach dem Intro in Ehrenfeld und am Hafen pixelgleich. Auch bei simuliertem Verlust und Wiederherstellen des WebGL-Kontexts während der Szene mit den Wünschen blieben beide Reisen intakt. Danach ließ sich der zwölfte Stich fliegen.
* Geprüft wurden die Sprachauswahl per Browser und Link, der manuelle Wechsel, die Rückkehr zu **Auto**, die Tastenliste nach der ersten Tastatureingabe im Touch-Profil, die Wirkung des Schalters und der Weg zu Export und Import über die Einstellungen. Die Textprüfung vergleicht Sprachpaare und Platzhalter. Sie trifft keine Aussage über literarische Qualität.

## Wege und Spielregeln

`npm test` hat 239 von 239 Tests bestanden. `node tests/pacing.mjs` und `node tests/pacing.mjs --master` zählen alle vollständigen Flugfolgen vom vorgegebenen Start aus, ohne Rückschritte. Zwei Wege dürfen auf demselben Knopf mit demselben Faden enden und zählen dennoch getrennt. Die Spalte „Wege“ summiert die Werte der einzelnen Muster. Die Zustandszahl unterscheidet nur den aktuellen Knopf, die verbrauchten Nähte und das Licht.

| Klassisch | Muster | Nähte | Wünsche | Wege | Zustände | Sackgassen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Altstadt | 10 | 127 | 10 | 488 | 2.484 | 352 |
| Ehrenfeld | 10 | 156 | 43 | 84 | 1.222 | 153 |
| Rheinauhafen | 10 | 192 | 50 | 91 | 3.361 | 606 |
| Gesamt | 30 | 475 | 103 | 663 | 7.067 | 1.111 |

| Meisterflug | Muster | Nähte | Wünsche | Wege | Zustände | Sackgassen |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Altstadt | 10 | 179 | 10 | 97 | 2.467 | 399 |
| Ehrenfeld | 10 | 219 | 43 | 57 | 3.480 | 666 |
| Rheinauhafen | 10 | 253 | 50 | 58 | 6.085 | 1.069 |
| Gesamt | 30 | 651 | 103 | 212 | 12.032 | 2.134 |

* Alle 60 Muster lassen mehrere Lösungen zu. In der klassischen Altstadt sind es 6 bis 254 pro Muster, in Ehrenfeld 5 bis 12 und am Hafen 6 bis 14. Im Meisterflug sind es 6 bis 16 in der Altstadt, 4 bis 8 in Ehrenfeld und 4 bis 8 im Hafen. Eine gelöste Strecke verbraucht alle Nähte genau einmal. Bereits besuchte Kreuzungen bleiben über andere offene Nähte erreichbar.
* In jedem Altstadtmuster liegt ein einzelner Wunsch auf einem Knopf mit zwei Nähten. Auf allen 488 klassischen und 97 Meisterflug-Lösungen der Altstadt wird der Herzknopf genau einmal angeflogen. Alle vollständigen Wege der Altstadt erhalten denselben Ordnungsbonus. Für die spätere Post gelten weiterhin die nummerierten Herzen.
* Jedes der 40 Postmuster hat genau eine vollständige Flugfolge mit den Herzen in Zahlenfolge. Alle vollständigen Flugfolgen nehmen jedes Herz genau einmal und den Brief zuletzt mit. Die Tests gleichen die Zahl der Texte in beiden Sprachen mit den Herzknöpfen ab.
* Auf der klassischen Venloer Straße führen sechs Wege über zehn Nähte. Im Meisterflug führen dort sechs Wege über 18 Nähte. Im Oberflächentest blieb der Brief auch nach allen drei Wünschen bei sieben Stichen gesperrt. Erst nach neun Stichen konnte der Flieger zur letzten Naht ansetzen. Die Rangliste zeigte 800 Punkte für eine andere Reihenfolge, 990 für die Zahlenfolge mit einem zurückgenommenen Stich und 1.000 für den perfekten Versuch.
* Der Test prüft für jeden erreichbaren unvollständigen Zustand einen lösbaren Tipp. Ist Rückwärtsfliegen nötig, prüft er, ob ein Stich weniger noch in einer Sackgasse bliebe. Den vorgeschlagenen Rückweg zu bestätigen kostet keinen weiteren Tipp. Die drei Tipps pro Veedel bleiben über Wiederholungen und Neuladen hinweg begrenzt.

### Letzte zwei Muster im Rheinauhafen

| Muster | Klassisch · Nähte | Wege | Meisterflug · Nähte | Wege | Wege in Zahlenfolge je Modus |
| --- | ---: | ---: | ---: | ---: | ---: |
| Kranhäuser | 22 | 10 | 27 | 8 | 1 |
| Hafenlichter | 23 | 8 | 28 | 6 | 1 |

Die beiden klassischen Muster wurden zuerst mit der unveränderten HTML-Datei der Version 3 geprüft. Eine unabhängige Suche bestimmte die Wege über die vollständige Nahtliste. In Chromium mit Maus und WebKit mit Touch-Emulation standen beim Einsammeln die Ziffern 1 bis 6 in der richtigen Reihenfolge auf den Herzen. Der Brief war der letzte Stich. Beide Ergebnisse zeigten 1.000 Punkte, null Tipps und null Rückschritte. Derselbe Versuch erzielte in der Offline-Datei von Version 4 im Modus Klassisch dieselben Ergebnisse. Die separate Datei `Hafenfinale.html` zeigt die beiden Versuche Schritt für Schritt, ohne auf den Spielstand zuzugreifen.

## Freischaltung und Speichern

Der Wechsel von Version 8 auf 9 wurde mit beiden HTML-Dateien in derselben Browserumgebung geprüft. In Chromium und WebKit blieben zehn klassische Sterne und zwei Stiche in Ehrenfeld sowie vier Sterne im Meisterflug und drei von zwanzig Stichen im fünften Muster erhalten. Das Intro ließ sich auf Englisch aufrufen, pausieren und schließen. Danach waren beide Reisen unverändert. Geprüft wurden auch die Musiklautstärke von 29 %, die Tastatureinstellung, das Album und die Sperre von Ehrenfeld im Meisterflug.

Für den Wechsel von Version 7 auf 8 wurden in Chromium und WebKit mit der alten HTML-Datei zehn klassische Sterne und vier Meisterflug-Sterne erflogen. Bei zwei Stichen auf der Venloer Straße und drei Stichen im fünften Meisterflug der Altstadt wurde unter derselben Adresse die Version gewechselt. Beide Routen, die Ranglisten, Albumkarten, die Freischaltung, Englisch, 29 % Musik und ausgeschaltete Tastenkürzel blieben erhalten.

Ein separater Vergleich mit Version 7 hat alle 35.577 möglichen Weganfänge einschließlich der fertigen Routen in beiden Reisen durchlaufen. Die angebotenen Züge, Tipps und Fortsetzungen waren identisch. Die 875 vollständigen Wege ergaben dieselben Punktzahlen für identische Hilfen und Rückschritte. Für 12.671 ausgewählte Zwischen- und Endstände wurden auch Laden und Sicherungsdateien verglichen. Darunter waren alle Weganfänge der Altstadt.

Die Freischaltung prüft den Abschluss pro Veedel. Bei neun klassischen Mustern in der Altstadt blieb der Meisterflug gesperrt. Der zehnte Abschluss öffnete ihn auch mit einem verbrauchten Tipp. Für Ehrenfeld genügten weder 20 klassische Muster allein noch der Meisterflug der Altstadt mit erst 19 klassischen Mustern. Für den Rheinauhafen wurden die Grenzen 29/30 in Klassisch und 19/20 im Meisterflug geprüft. Eine neue Reise behält die Entdeckungen, leert offene Versuche und setzt den jeweiligen Tippvorrat zurück.

Für den Wechsel von Version 6 auf 7 erzeugte die unveränderte HTML-Datei aus Version 6 in Chromium und WebKit zehn klassische Sterne, zwei Stiche in Ehrenfeld sowie vier Sterne im Meisterflug und drei von zwanzig Stichen im fünften Muster. Beide Flugbücher, beide angebrochenen Routen, die Moduswahl, 29 % Musiklautstärke, Englisch und die deaktivierten Tastenkürzel blieben erhalten. Geprüft wurden auch die Veedelfreigabe, das Stadtalbum und das manuelle Intro.

In Version 6 wurde im simulierten iPhone über **Einstellungen → Spielstand** nach einem Stich am Fischmarkt eine Datei heruntergeladen. Nach einem weiteren Stich zeigte die Importvorschau zwei von sechs Stichen auf dem Gerät und einen in der Datei. Nach **Übernehmen** und Öffnen des Orts im Flugbuch erschien der eine gespeicherte Stich. In Chromium und WebKit wurden zusätzlich die beiden unterschiedlichen Nahtzahlen von Klassisch und Meisterflug sowie ein Import über die Modusgrenze hinweg geprüft.

Für den Wechsel von Version 4 auf 5 erzeugte die unveränderte HTML-Datei aus Version 4 in zwei isolierten Testprofilen einen Meisterflug mit vier perfekten Wertungen, drei Stichen im fünften Muster und englischer Sprache. Das klassische Flugbuch war leer. Unter derselben Adresse lud danach Version 5. Der Meisterflug ließ sich unverändert fortsetzen. Die vier Orte waren bereits im Stadtalbum. Nach dem zehnten Meisterflug blieb Ehrenfeld bis zur klassischen Reise gesperrt. Für diese Prüfung wurden ausschließlich Teststände verwendet.

Für beide Reisen wird der Stand nach jedem der 1.126 Stiche erneut eingelesen. Nach jedem erfolgreichen Muster prüfen die Tests die 1.000 Punkte und den vollständigen Dateiexport mit anschließendem Import. Weitere Fälle prüfen Zwischenstände, unzulässige Eingaben, die Wiederherstellung mehrerer Versuche, gleiche Punktzahlen und das Zusammenführen von Dateien. Unlesbare, zu große oder widersprüchliche Sicherungen wurden abgelehnt.

Ein Browserdurchlauf mit je einem offenen Versuch und einem verbrauchten Tipp pro Reise wechselte zwischen beiden Modi, exportierte den Meisterflug, startete ihn neu und lud die Datei aus den Einstellungen der klassischen Reise. Der Vergleich zeigte das passende Flugbuch. Beide Wege, die Tipps und die Moduswahl blieben nach Neuladen erhalten. Der Import vermischt die Ranglisten beider Reisen nicht.

Beim vorherigen Versionswechsel erzeugte die unveränderte HTML-Datei aus Version 3 in je einem isolierten Chromium- und WebKit-Profil einen Spielstand mit 29 Ergebnissen und elf Stichen bei „Hafenlichter“. Unter derselben lokalen Adresse lieferte der Test dann die HTML-Datei aus Version 4 aus. Nach einem Abstecher in den Meisterflug mit einem Tipp war der klassische Stand vollständig unverändert. „Kranhäuser“ behielt seine 990 Punkte. Die übrigen zwölf Stiche bei „Hafenlichter“ führten zu 1.000 Punkten.

Die Übernahme älterer Spielstände wurde in Version 3 zusätzlich an vier mit dem Code aus Version 2 erzeugten Sicherungen geprüft. Die Dateien deckten den Beginn und die Mitte von Ehrenfeld, den Übergang zum Hafen und das Finale ab. Freischaltungen und gültige Altstadtflüge blieben erhalten. Die ersetzten Strecken starteten ohne die alten Wertungen. Das Ergebnis ließ sich in Version 3 sichern und erneut öffnen. Die Tests decken auch die erste Altstadtversion ab.

## Tastatur, Spielanleitung und Stadtalbum

* `npm run test:keyboard` hat auf der Website im lokalen Vorschauserver und in der eigenständigen HTML-Datei in Chromium und WebKit beide Reisen mit der Tastatur gelöst. Bei den Stichen wechselten sich Enter und Leertaste ab. In jedem Veedel ging es nach dem klassischen Abschluss sofort in den Meisterflug. Der Test prüft die Freischaltung über Titelbild, Ergebnis und Flugbuch, den Wechsel zurück zu einem offenen Versuch sowie die Bedienung der Hilfe, der Ortskarten und des Nachtflugs. Alle 60 Ergebnisse erreichten 1.000 Punkte.
* Beim ersten Durchgang übersprang die Tab-Taste in WebKit einzelne Schaltflächen. Explizite Tabstopps in der Reihenfolge des Dokuments behoben das. Ein weiterer Test zeigte, dass der Fokus nach dem Fliegen aus dem Textplan gelegentlich in den Browser wechselte. Nach der Korrektur blieb der Fokus beim Spielfeld. Der Wechsel über den Textplan, Tab und Leertaste gelang in einem gezielten WebKit-Test 48-mal hintereinander.
* Die Steuerung ist über die Anleitung und die Einstellungen erreichbar. Die Hilfe zeigt beide Tasten zum Fliegen sowie Z und Rücktaste zum Lösen. P öffnet keinen Plan mehr. Ein Test prüft, dass dabei der Zähler der Tipps und der erste Zug unverändert bleiben. Die dauerhafte Leiste wurde auf allen drei Bildschirmen entfernt.
* `npm run test:guide` öffnet die drei Porträts und alle 30 Karten bei 320 × 568, 667 × 375 und 1180 × 755. Der Test prüft pro Karte die Überschrift, den Ortsbericht, das Ziel des Quellenlinks und das Dekodieren eines eigenen Bildes mit 540 × 324 Pixeln. Er prüft auch das Überfahren und Schließen der eingeblendeten Hinweise, das Ausbleiben eines unbeabsichtigten Pausenmenüs sowie die Sperre bei einem leeren Meisterflug-Import.

Die automatische Prüfung mit axe-core 4.14.0 umfasste 46 Ansichten einschließlich der Sprechblasen, der Pause und des Sprachwechsels in Chromium und WebKit, jeweils auf Deutsch und Englisch. Das ergab 184 Prüfungen. Die zugänglichen Namen der beiden Sprachschalter enthalten nach einer Korrektur auch die sichtbaren Kürzel DE und EN. Bei der abschließenden Prüfung meldete das Werkzeug keine Verstöße. Für die Textkontraste auf wechselnden Hintergründen konnte es kein vollständiges Urteil abgeben.

Eine zweite Prüfung verglich die Schriftfarbe mit demselben Bild bei ausgeblendeter Schrift. Sie erfasste das fünfte Perzentil des Kontrasts an den sichtbaren Buchstaben. Der Prüfwert beträgt 4,5 zu 1 für normalen Text und 3 zu 1 für große Schrift. Bei angehaltener Szene lagen die geprüften Textabschnitte einschließlich der Sprachkürzel in beiden Browsern im Zielbereich. Erfasst wurden elf Sprechblasen in acht Formaten pro Sprache und Browser, insgesamt 352 Ansichten. Das sind Stichproben auf ausgewählten Hintergründen.

In Version 8 erfasste die separate Layoutprüfung das Titelbild pro Browser in 193 Größen. Die elf Sprechblasen in Version 10 wurden zusammen mit den fünf Schaltflächen sowie dem Tonhinweis für Maus und Touch in 688 Formaten je Sprache und Browser geprüft, darunter im kurzen Querformat mit 844 × 280 Pixeln. Nach der Korrektur von Abständen auf schmalen und flachen Bildschirmen meldeten Chromium und WebKit keine Überschneidungen, abgeschnittenen Bedienelemente oder Änderungen des Bildausschnitts zwischen den Sprechblasen.

Diese Tests ersetzen weder eine Prüfung mit Screenreadern noch Spieltests mit Menschen, die auf assistive Technik angewiesen sind.

## Browser und Bedienung

| Umgebung | Umfang |
| --- | --- |
| Chromium, Deutsch, 1280 × 800 | Produktionsbuild und HTML-Datei, Maus, Ziehen, Tastatur, 60 Muster, 1.126 Stiche, Nachtflüge, PNG und Fortsetzen |
| WebKit, Englisch, 390 × 844 mit Touch-Emulation | Produktionsbuild und HTML-Datei, 60 Muster, 1.126 Stiche, Querformat, reduzierte Bewegung, Nachtflüge und PNG |
| Chromium mit Pixel-7-Profil, Deutsch, 412 × 839 bei 2,625-facher Pixeldichte | In Version 8 alle 60 Muster bei aktiver Bewegung mit 1.126 Touch-Eingaben für die Stiche, auch im Querformat. Geprüft wurden Spielpause, Einstellungen, Fortsetzen nach Neuladen und sechs Ortskarten. |
| Safari im iOS-26.5-Simulator, iPhone 17e, Deutsch und Englisch | Version 9 auf Deutsch mit beiden Dialogstimmen, Wiederholung, Übergang ins Spiel und Mias Wunsch. Version 7 auf Deutsch mit Intro, Start, Fortsetzen, Hintergrundwechsel und Ton. In Version 6 wurde auch die englische Fassung geprüft. In Version 5 liefen alle 30 klassischen Muster und der erste Meisterflug mit Touch-Gesten, Drehen des Geräts, erneutes Laden, Stadtalbum, Nachtflug und gespeicherte Postkarte |
| Firefox, Deutsch, 1024 × 768 | HTML-Datei, alle 1.126 Stiche, Veedelwechsel, Ranglisten und Nachtflüge |
| Chromium mit simulierten Ausfällen | WebGL-Kontext verlieren und wiederherstellen, blockierter Speicher, fehlendes Web Audio und fehlendes WebGL 2 |

Der frühere Safari-Durchlauf über die gesamte klassische Reise lief in Version 5 auf einem eigenen temporären Simulator. Am Fischmarkt wurden sowohl Ziehen als auch Tippen erprobt. Alle 30 klassischen Abschlüsse zeigten 1.000 Punkte. Im Nachtflug ließ sich der Hafen per Wischgeste drehen. Der Download enthielt die gedrehte Ansicht ohne Bedienelemente als PNG mit 780 × 1.398 Pixeln. Die letzte Änderung am Briefstempel wurde anschließend in Chromium und WebKit geprüft.

`npm run test:browser` und `npm run test:browser -- --master` bedienen in Chromium und WebKit die sichtbare Oberfläche. Die Prüfungen umfassen auch Gegenwind, Lichtwechsel, den Wechsel zwischen offenen Versuchen, verschachtelte Dialoge, den Brief im Flugbuch, den Dateiimport mit Bestätigung und die Rückkehr aus dem Fotoalbum. Im Test wurden keine externen Laufzeitabrufe durch das Spiel festgestellt.

In beiden Modi wurde auch ein Abzweig gewählt, von dem aus der Brief erreichbar blieb, aber keine Fortsetzung in Zahlenfolge mehr möglich war. Die Erklärung erschien erst nach einem angeforderten Tipp. In beiden Browsern ließ sich der gezeigte nächste Stich fliegen.

Ein zusätzlicher Test der HTML-Datei aktiviert die Knöpfe über das DOM. Er bestimmt die Routen unabhängig von der Spiellogik aus der Liste der Nähte, dem Wind und den Lichtwechseln. In Chromium und WebKit durchlief er jeweils alle 175 klassischen Postrouten mit 3.046 Stichen sowie 115 Meisterflug-Routen mit 2.713 Stichen. Nach jedem Flug überprüfte er den gespeicherten Weg, die Zahl der Briefzeilen und die Punktzahl. Pro Browser ergaben 40 Flüge ohne Hilfen und Rückschritte 1.000 Punkte, 250 ergaben 800. Nach dem Erstellen der HTML-Datei lässt sich der Test mit `node tests/deliveries.mjs` und `node tests/deliveries.mjs --master` wiederholen.

Der Maus-Test verschiebt den Zeiger auf acht freie Positionen um den Startknopf und wiederholt das nach einem Stich am nächsten Knopf. Er prüft im gerenderten Bild die helle Papierspitze in der erwarteten Richtung. Das gespeicherte Muster bleibt bei allen 16 Bewegungen unverändert. Ziehen bis zu einem gültigen Nachbarn setzt erst beim Loslassen einen neuen Stich. Bei einem abgebrochenen Ziehen bleibt der Zug aus. Der Flieger kehrt auch bei reduzierter Bewegung sichtbar auf den Knopf zurück. Geprüft mit Bewegung in Chromium sowie mit reduzierter Bewegung in Chromium und WebKit.

Für das Titelbild wurden in Chromium und WebKit jeweils 193 Fenstergrößen mit Breiten zwischen 320 und 1600 CSS-Pixeln geprüft. Die Überschrift, der Untertitel und die sichtbaren Schaltflächen blieben innerhalb der Fenster und überdeckten einander nicht. Die Freischaltung über Titelbild, Flugbuch und Veedelabschluss wurde zusätzlich in 13 Formaten geprüft.

Die neuen Wunschkarten wurden für alle zehn Muster der Altstadt in beiden Sprachen und beiden Reisen aus der Belohnung geöffnet. Ausgewählte Karten und Spielzustände wurden zusätzlich in 19 Formaten zwischen 320 × 460, 844 × 280 und 1440 × 900 geprüft. Beim langen Namen der Hohenzollernbrücke reichte der Text im ersten Durchlauf bis zum Stempel. Nach der Korrektur blieb der Bereich frei. Die Prüfungen umfassten auch Rücknahme, Neustart, Neuladen und Öffnen aus der Rangliste.

Die frühere Layoutprüfung in 18 Fenstergrößen von 320 × 568 bis 2560 × 1080 umfasste Titel, alle Muster, ausgewählte Belohnungen und Fortsetzen. Die Knopfmitten lagen mindestens 40 CSS-Pixel auseinander. Die 20 Briefe der klassischen Reise wurden in Version 3 zusätzlich in elf Größen auf Deutsch und Englisch geprüft.

Bei einem WebKit-Durchlauf las der Test nach dem Wechsel auf 667 × 320 die neue Fensterbreite, bevor der Browser das Größenereignis an das Spiel geschickt hatte. Ein gesonderter Test wechselte je 64-mal zwischen 390 × 844 und 667 × 320. In WebKit lagen 31 und in Chromium 29 Sofortmessungen vor der Neuberechnung und zeigten abgeschnittene Knöpfe. Im ersten Animationsbild danach lagen alle 13 Knöpfe in sämtlichen 128 Fällen im sichtbaren Bereich und waren an ihrer Mitte zu treffen. Die reguläre Prüfung misst jetzt in diesem ersten Bild und kontrolliert auch die Rückkehr ins Hochformat.

Firefox meldete bei der Tiefentextur eine implementierungsabhängige Filterung. Die 3D-Ansichten zeigten Stadt, Licht und Flieger. In Version 3 wurde in beiden anderen Browsern beim Wechsel der drei Veedel und bei 96 Größenänderungen die Anzahl der WebGL-Objekte verfolgt. Nach der ersten Größenänderungsserie lagen die Zähler niedriger. Sie blieben über zwei weitere Serien stabil. Die gemessenen Animationsaufrufe lagen meist bei rund 60 pro Sekunde. Daraus lässt sich keine Bildrate eines echten Mobilgeräts ableiten.

## Schwierigkeit und Spieldauer

Der [Test der Abzweigungen](../tests/difficulty.test.mjs) betrachtet jede vollständige Lösung. Er zählt Stellen, an denen ein falscher Abzweig noch mindestens vier Stiche zulässt, aber keinen vollständigen Weg mehr bietet. Maßgeblich ist die kleinste Zahl solcher Stellen über alle Lösungen des jeweiligen Musters. Bei jedem der 30 neuen Muster liegt sie höher als beim klassischen Gegenstück, auch wenn man die Herzen in beliebiger Reihenfolge nimmt. Für die 20 Postmuster bestätigt eine zweite Auswertung denselben Vergleich mit verbindlicher Zahlenfolge.

Im Meisterflug hat jede Lösung in der Altstadt mindestens eine solche Stelle, in Ehrenfeld mindestens drei und im Rheinauhafen mindestens fünf. Bei den Kranhäusern sind es mindestens sechs, bei den Hafenlichtern sieben. Selbst wenn man jeden Zug ausschließt, der eine Gruppe unbenutzter Nähte abtrennt, bleiben im Meisterflug mindestens eine solche Stelle in jedem Altstadtmuster und mindestens zwei in jedem Postmuster. Diese Zählung beschreibt den Aufbau der Rätsel. Wie schwierig sie einem einzelnen Spieler vorkommen, hängt auch von seiner Strategie ab.

Bei einer gleichverteilten Zufallsauswahl unter den jeweils zulässigen Flügen gelingt ein Muster ohne Zurückwickeln in Klassisch im Mittel zu 36,77 % in der Altstadt, zu 23,03 % in Ehrenfeld und zu 3,88 % im Hafen. Auf der Venloer Straße sind es 66,67 %, beim Veedelsfest 3,09 % und bei den Hafenlichtern 0,33 %. Für diese Rechnung genügt jede vollständige Lösung. Im Meisterflug liegen die drei Mittelwerte bei 6,81 %, 1,56 % und 0,37 %.

Die Zeitschätzung verwendet 2.000 simulierte Durchläufe pro Veedel. Für eine Entscheidung sind 2,7 Sekunden angesetzt, für einen eindeutigen Zug 0,98 Sekunden, für eine Sackgasse 3,4 Sekunden zuzüglich 0,53 Sekunden pro gelöstem Stich, für einen Musterwechsel 4,85 Sekunden und für die Einführung 14 Sekunden. Bei 45 % der Entscheidungen betrachtet das Modell die Lösbarkeit des Restwegs, nach zwei Fehlwegen in einem Muster immer. Freiwilliges Lesen und Nachtflüge kommen hinzu.

| Klassisch | 10. Perzentil | Median | 90. Perzentil |
| --- | ---: | ---: | ---: |
| Altstadt | 5 min 9 s | 5 min 44 s | 6 min 27 s |
| Ehrenfeld | 5 min 39 s | 6 min 15 s | 6 min 59 s |
| Rheinauhafen | 7 min 52 s | 8 min 40 s | 9 min 32 s |

| Meisterflug | 10. Perzentil | Median | 90. Perzentil |
| --- | ---: | ---: | ---: |
| Altstadt | 7 min 29 s | 8 min 25 s | 9 min 25 s |
| Ehrenfeld | 9 min 9 s | 10 min 13 s | 11 min 12 s |
| Rheinauhafen | 11 min 5 s | 12 min 10 s | 13 min 8 s |

Ein zusätzlicher Chromium-Durchlauf in Version 3 mit Musik und vorgegebenen Denkpausen dauerte in der Altstadt **5 min 52 s**. Von 146 Flügen wurden 19 zurückgenommen. Ab Ehrenfeld wurden die Denkpausen auf 45 % verkürzt und die Briefe geöffnet. Auf die Altstadt folgten 180 Flüge mit 24 Rückschritten in Ehrenfeld und 243 mit 51 Rückschritten am Hafen. Insgesamt ergaben 569 Flüge abzüglich 94 Rückschritten alle 475 Nähte. Der Test korrigierte 31 Sackgassen und verbrauchte alle neun Tipps. Nach 15 min 15 s endete er im Nachtflug mit einem durchgängigen Audiokontext und ohne protokollierte Fehler.

Der Durchlauf begann vor den letzten Anpassungen an Texten, Layout und Papiergeräusch. Die Zeitwerte und Wahrscheinlichkeiten sind Modellwerte. Es wurden keine unvorbereiteten Spieler beobachtet.

## Ton und Vorschau

Der Dialog, die Geräusche und der Walzer teilen sich einen Audiokontext. `npm run test:dialogue` prüft die Stimmen getrennt von der Musik, die Pause mitten in einem Satz, Stummschalten, Wiederholen und das Verlassen des Intros. Bei Omas erster Antwort wechselt die Prüfung die Sprache. Sie vergleicht den Text, den tatsächlich abgespielten Audiopuffer, Start und Länge des neuen Satzes. Eine zweite Wahl derselben Sprache darf keinen neuen Satz starten. Die Pause bleibt auch beim Wechsel erhalten. Nach dem Neuladen gilt die gewählte Sprache weiterhin.

Eine auf rund zehn Bilder pro Sekunde gedrosselte Darstellung ließ vor der Korrektur gut 3,8 Sekunden bis zur ersten Antwort vergehen. Die Zeitbegrenzung der Flugphysik hatte auch die Bildfolge des Intros verlangsamt. Im gleichen Versuch nach der Trennung betrug die Pause 0,97 Sekunden in Chromium und 0,92 Sekunden in WebKit. Der Test prüft die ersten drei Einsätze auch bei dieser Bildrate.

Weitere Versuche in Chromium und WebKit simulierten einen Ausfall der MP3-Datei, eine um mehrere Sekunden verzögerte Antwort und einen späten ersten Tipp. Ohne Datei waren die Sprechblasen lesbar und der erste Flug ließ sich starten. Bei Verzögerung setzte die Stimme mit Omas vollständiger Antwort ein. Nur die deutsche Tonspur wurde für diese Durchläufe angefordert.

In einem gesonderten Durchlauf öffneten beide Browser das Spiel mit englischem Sprachparameter und deutschem Browserprofil. Beim mehrfachen Umschalten während des verzögerten Downloads wurde jede Spur nur einmal angefordert. Der Parameter verschwand nach der manuellen Wahl aus der Adresse. Ein weiterer Wechsel bei pausierter Wiederholung ließ den Flug nach dem ersten Stich unverändert. Auch das erneute Öffnen verwendete die zuletzt gewählte Sprache.

Die erste Fassung des Intros legte mehrere kurze, gestimmte Geräusche über den Walzer. Beim ersten Ansehen und bei der Wiederholung lief jeweils eine Web-Audio-Instanz. Seit Version 7 spielt eine Klaviermelodie mit leiser Begleitung durch. Beim Flattern, Öffnen und Falten des Briefs und beim Wind werden nur noch gefilterte Geräusche erzeugt. Die gesonderte Aufnahme beider Durchläufe in Version 7 registrierte je 14 Geräusche und keine zusätzlichen melodischen Einsätze aus der Bildfolge.

Für Version 9 öffnete Safari im iOS-26.5-Simulator auf einem eigenen iPhone 17e den lokalen Produktionsbuild mit vorgeschaltetem Messgerät. Beim ersten Besuch meldete Web Audio zunächst `interrupted`. Ein Tipp mitten ins Bild reichte, um Mias ersten Satz von vorn zu hören. Das Spiel übernahm nach dem Gespräch selbstständig den Fischmarkt. Ein Tipp auf den Herzknopf löste den ersten Stich und Mias Wunsch aus. Bei einem zweiten Test startete die Geschichte über **Intro** auf dem Titelbild und kehrte dorthin zurück. In beiden Durchläufen starteten alle elf Sätze mit einem einzigen Audiokontext, ohne gleichzeitige Stimmen. Der Pegel hinter der stummen Testausgabe blieb null.

Für Version 7 wurde im iOS-26.5-Simulator ein iPhone 17e verwendet. In Safari war das Signal vor der ersten Eingabe null. Bei einem neuen Besuch reichte eine Berührung der Stadt im Intro. In einem zweiten Durchlauf ohne Berührung bis zum ersten Rätsel reichte der erste Stich. Mit Spielstand lud **Weiterfliegen** den gespeicherten Stich und startete die Wiedergabe mit demselben Tipp. Beim Wechsel in den Hintergrund verstummte der Ton. Beim erneuten Starten der Geschichte vom Titelbild blieb es bis zur Rückkehr ins Menü bei einem Audiokontext. Alle vier Fälle wurden ohne Betätigung des Lautsprechers getestet.

Für Version 12 liefen drei vollständige Intros vom Laden bis zum ersten Spielfeld ohne Eingabe. Chrome mit freigegebenem Autoplay spielte alle elf Sätze ab und erreichte das erste Spielfeld nach rund 60 Sekunden. Bei gesperrtem Autoplay liefen in Chrome und im mobilen WebKit-Testprofil alle elf Einblendungen mit längerer Lesedauer weiter. Das Spielfeld erschien nach 106 bis 107 Sekunden. Beim Start mit später Freigabe wurde auch nach mehr als sieben Sekunden der vollständige erste Satz abgespielt.

Beim Vergleich mit frischen Profilen startete Chrome das Spiel über einen angeklickten Link derselben Herkunft mit Ton. Beim direkten Aufruf und über einen Link von einer anderen Herkunft blieb der Audiokontext zunächst angehalten. Das mobile WebKit-Profil erlaubte in keinem der drei Fälle einen Start mit Ton. Das Verhalten einzelner Geräte und Einstellungen kann abweichen. Chrome hat in einem eigenen regulären Testprofil keine Fehler im Manifest oder bei der Installierbarkeit gemeldet.

Beim normalen Öffnen versucht das Spiel, den Audiokontext sofort zu starten. In einem leeren Testprofil mit Chrome 159 und freigegebenem Autoplay wurde Musik schon vor der ersten Eingabe gemessen. Mit gesperrtem Autoplay war das Signal zunächst null. Im Profil mit gesperrtem Autoplay lag das Musiksignal im Test 60 bis 169 ms nach der ersten Eingabe an. Getestet wurden ein Klick auf Stadt, Lautsprecher oder Titel, Tippen, die Tab-Taste, **Losfliegen**, das Öffnen der Einstellungen und die Intro-Wiederholung. Eine simulierte Unterbrechung der Audiowiedergabe benötigte einen längeren Wiederanlauf. WebKit meldete vor der ersten Berührung teilweise einen unterbrochenen statt eines angehaltenen Audiokontextes. Beide Fälle lösen denselben Hinweis aus. Ein erster Tipp auf den Lautsprecher aktiviert die Wiedergabe in diesem Zustand.

`npm run test:audio` prüft das Verhalten bei erlaubter und eingeschränkter Wiedergabe sowie beim Laden mit simuliertem ausgeblendeten Tab. Die Rückkehr wird vor jeder Auswertung im Hauptfenster des Tests ausgelöst, da ein Skript des Testwerkzeugs selbst als Benutzereingabe gewertet werden kann. In einem weiteren Versuch mit zwei Tabs im selben Chrome-Fenster blieb der Ton bei den Standardeinstellungen nach dem Fokuswechsel gesperrt. Headless Chrome meldete beide Tabs als sichtbar. Der Fokuswechsel und der simulierte ausgeblendete Tab sind deshalb zwei getrennte Prüfungen. Manuell stummgeschaltete Tabs und der Fall mit beiden Reglern auf null bleiben ohne Hinweis und ohne Signal.

In Version 7 lief im In-App-Browser von Codex am Mac der lokale Produktionsbuild unter einer eigenen Adresse. Vor der ersten Eingabe zeigte die Web-Audio-Uhr null. **Weiter** im Intro genügte zum Start. Sie lief beim Übergang zum Fischmarkt mit einem einzigen Audiokontext weiter. Nach dem Neuladen reichte **Weiterfliegen**. Diese Prüfung erfasst die laufende Audiouhr.

Die Pegelmessung in Chrome, WebKit und dem iOS-Simulator verwendet den Web-Audio-Ausgang vor einer stummen Testausgabe. Sie prüft die vom Spiel erzeugten Audiodaten. Die Lautsprecher eines physischen Handys und die eingebettete Ansicht der mobilen ChatGPT-App wurden dabei nicht geprüft.

Die Regler für Musik sowie für Effekte und Stimmen beginnen bei jeweils 30 %. Beide Regler, das Speichern eigener Werte, Stummschalten und der ausgeblendete Tab wurden geprüft. Beim Pausieren spielte die Musik leise weiter. Die Verstärkung wechselte von 0,30 über 0,096 zurück auf 0,30. Die Systemlautstärke blieb unverändert. Stummschalten wirkt im aktuellen Tab und übersteht dort das Neuladen. Ein zweiter Tab behielt die beiden Reglerwerte 24 % und 0 % und startete mit hörbarer Musik. Die gespeicherte Stummschaltung einer älteren Version verhinderte den Start beim nächsten Besuch nicht.

Der rund 57 Sekunden lange Clip aus Version 3 mit 1440 × 900 Pixeln und Stereoton zeigt einen Wiederholungsversuch auf der Venloer Straße, den Brief, die Rangliste und zwei Nachtflüge. Im vorbereiteten Teststand sind die Veedel bereits freigeschaltet und zwei Ergebnisse hinterlegt. Der gezeigte Weg bringt 800 Punkte. Die perfekte Route bleibt offen. Der Ton stammt aus dem Spiel. Die Klickpositionen stammen aus dem Ereignisprotokoll der Aufnahme.

Die zweite Aufnahme zeigt rund 24 Sekunden aus Version 4. In einem vorbereiteten Meisterflug-Spielstand beginnt ein neuer Versuch beim Veedelsfest. Während der Zeiger im freien Raum kreist, folgt ihm der Papierflieger. Dazu kommen ein Lichtwechsel und das Ziehen zum ersten Herz. Die Aufnahme enthält die Musik und Geräusche des Spiels. Sie entstand vor der letzten Korrektur für abgebrochene Ziehgesten bei reduzierter Bewegung. Die übrigen Stiche sind nicht zu sehen.

Die rund 34 Sekunden lange Vorschau aus Version 5 beginnt mit einem Teststand nach neun klassischen Mustern und 13 von 15 Stichen in „Kölsch Hätz“. Sie zeigt die Tastenübersicht, zwei Stiche mit Pfeiltasten und Eingabe, die fertige Altstadt, eine Seite aus dem Stadtalbum sowie den ersten Meisterflug. Der Ton stammt direkt aus der Partie. Die Tastensymbole und der Mauszeiger folgen den protokollierten Eingaben. Die Aufnahme entstand vor der letzten Anpassung der Anzeige für gesperrte Veedel und der Fokusrückgabe aus dem Textplan.

Die deutsche Aufnahme von Version 10 zeigt in rund 81 Sekunden das Intro, alle sechs Stiche am Fischmarkt und Mias Wunschkarte. Die englische Aufnahme endet nach dem Übergang zum ersten Rätsel. Beide verwenden den Stereoton des Spiels mit der Voreinstellung von 30 % und erlaubter automatischer Wiedergabe. In beiden Mitschnitten gab es genau elf Stimmeinsätze. Der höchste gemessene Pegel vor dem Videoexport lag jeweils bei rund −8 dBFS.

Für die Antwortzeiten wurden die Startzeiten der tatsächlich abgespielten Aufnahmen mit der ersten und letzten hörbaren Silbe verglichen. Als Näherung wurden 10 Millisekunden lange Abschnitte mit einem Effektivpegel über −45 dBFS verwendet. Die sieben direkten Antworten folgten im deutschen Mitschnitt nach 0,86 bis 1,04 Sekunden, im englischen nach 0,84 bis 1,20 Sekunden. Die drei längeren Pausen fallen auf den Windstoß, die davonfliegenden Wünsche und den ersten Flug.

### Stille Browserprüfungen

Die [Browserhilfe für Tests](../tests/quiet-page.mjs) schaltet nur in den automatisierten Tests einen Verstärker mit dem Wert null vor den Audioausgang. Der Test für Titel und Pause sowie der Test für die Regler messen vor und hinter diesem Verstärker. In Chromium und WebKit lag nach einem Stich Musik vor dem Verstärker an. Der Ausgangspegel blieb bei null. Diese Schaltung wird weder in die Website noch in die mitgelieferte HTML-Datei eingebaut.

### Linkvorschau

Chromium und WebKit haben die Angaben für Open Graph und die große Karte im lokalen Produktionsbuild mit abgeschaltetem JavaScript gelesen. Beide Bilder ließen sich in der angegebenen Größe von 1200 × 630 und 960 × 960 laden. Geprüft wurden auch die SVG-, ICO- und PNG-Dateien, die drei eingebetteten ICO-Größen und die absoluten HTTPS-Adressen auf `licht-an.mrbubbles-src.dev`. Ein separater Aufruf von `npm run share` erzeugte beide Vorschaubilder und alle drei Rasterdateien erneut. Der Bytevergleich ergab identische Ergebnisse. Die lokale Prüfung hat nur die Dateien des Spiels angefordert. Sie simuliert keine Vorschau eines bestimmten sozialen Netzwerks.

## Build

`npm run build` prüft TypeScript und erstellt das Spiel mit Vite. Die JavaScript-Datei hat etwa 841 kB, mit gzip etwa 249 kB. Vite weist auf die Größe über 500 kB hin. Das zusammenhängende Skript ermöglicht die eigenständige Offline-Datei mit den eingebetteten Schriften und Lizenztexten. `npm run portable` erzeugt diese Datei nach dem Build. Sie enthält alle 30 Bilder. In der Website werden die WebP-Bilder erst beim Öffnen der jeweiligen Karte oder Übersicht geladen.
