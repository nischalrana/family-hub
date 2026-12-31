# Recorded story voices

Computer-made recordings of the stories in `../stories.js`, made with [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache License 2.0, see `LICENSE.txt`). Heart is `af_heart`, Emma is `bf_emma` and Puck is `am_puck`, at 0.95 times the talking speed of each level.

`../recorded.js` explains the times in the `.json` files and plays them. If a story's text changes, record it again: `node test/reading.mjs` says which ones, and until then the device's own voice reads that story.
