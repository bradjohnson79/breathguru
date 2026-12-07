# Your chant recordings

Drop your own chant recordings here (WAV, M4A, AIFF or MP3), one file per mantra,
named by the mantra:

| File                    | Mantra                            |
|-------------------------|-----------------------------------|
| om                      | Om                                |
| so-hum                  | So Hum                            |
| om-shanti               | Om Shanti                         |
| om-namah-shivaya        | Om Namah Shivaya                  |
| om-mani-padme-hum       | Om Mani Padme Hum                 |
| lokah-samastah          | Lokah Samastah Sukhino Bhavantu   |

Each one is a single full chant (for example one long "Ommmmm"). It plays for the
"slowly" demonstration and every chant you do together, for all three gurus.

Optional: the separate sounds taught one at a time, numbered in order, such as
`om-sound-1` ("Aaah"), `om-sound-2` ("Ooooh"), `om-sound-3` ("Mmmmm").

Then run `python3 scripts/voice/build-chants.py`. It trims silence, evens out the
loudness, saves the app copies in assets/chants and updates src/data/chants.ts.
Any mantra without a recording keeps the guru's voice.
