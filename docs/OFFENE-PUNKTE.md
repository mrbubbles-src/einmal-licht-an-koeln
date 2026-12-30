# Offene Punkte nach Version 14

## Ton beim ersten Besuch

Beim direkten Öffnen der [Spielseite](https://licht-an.mrbubbles-src.dev/) wurden unterschiedliche Ergebnisse beobachtet.

| Browser | Beobachtung |
| --- | --- |
| Chrome auf dem iPhone | Musik startete beim letzten Test ohne Eingabe. |
| Safari auf dem iPhone | Die Musik startete erst nach einer Eingabe. |
| Chrome im Inkognitofenster am Computer | Kein hörbarer Start ohne Eingabe. |

Die Ergebnisse gelten für die getesteten Geräte und Browserprofile. Das Spiel versucht beim Laden, die Musik sofort zu starten. Der viersekündige Hinweis läuft von selbst aus. Wer nichts hört, kann das Bild antippen oder anklicken. Die erste gesprochene Zeile beginnt erst nach dem Hinweis.

### Nächste Tests

1. Auf einem echten iPhone in Safari und Chrome sowie am Computer in Chrome mit normalem und privatem Fenster vergleichen. Jeweils einen direkten Aufruf und das Öffnen über einen Link prüfen. Browser- und Betriebssystemversion, Medienlautstärke und Stummschaltung festhalten.
2. Vor der ersten Eingabe den Zustand von `AudioContext`, den Fortschritt von `currentTime` und das Signal am Ausgang prüfen. So lässt sich unterscheiden, ob der Browser den Start blockiert oder ob das Spiel trotz laufender Audiozeit still bleibt.
3. Im ersten Satz in eine andere App wechseln und zurückkehren. Prüfen, ob Musik und Stimme ohne weiteren Tipp an derselben Stelle weiterlaufen. Auch einen schnellen Wechsel, die Bildschirmsperre und absichtlich stummgeschalteten Ton testen.

Ziel ist ein hörbarer Start, wo der Browser ihn erlaubt. Bei blockierter Wiedergabe soll die erste normale Eingabe genügen. Dabei darf kein Satz verloren gehen, keine zweite Musikspur entstehen und eine bewusste Stummschaltung muss erhalten bleiben.

Die relevanten Stellen sind [Tonstart und Rückkehr](../src/ui/audio.ts), [Tonhinweis](../src/ui/overture.ts), [Musik](../src/game/music.ts) und [Sprachwiedergabe](../src/game/dialogue.ts). Nach `npm ci` und `npm run build` lassen sich die Browserprüfungen mit `npm run test:audio`, `npm run test:return` und `npm run test:dialogue` ausführen. Dafür werden Chromium und WebKit aus Playwright benötigt. Die automatisierten Tests messen das Signal vor einem stummen Testausgang. Ob der Lautsprecher auf einem bestimmten Gerät tatsächlich Ton ausgibt, muss am Gerät geprüft werden.
