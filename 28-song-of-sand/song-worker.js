// A separate thread: computes the requested bars one by one, so the scene never freezes
import { createBar } from './song.js';
onmessage = ({ data: { albumName, b } }) => {
  const { L, R } = createBar(albumName, b);
  postMessage({ albumName, b, L, R }, [L.buffer, R.buffer]);
};
