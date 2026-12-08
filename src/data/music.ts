// Songs for the little record player on each country page (top right).
// Clicking the record plays a random song from the country's list; nothing
// plays automatically.
//
// `src` is an audio file you're allowed to use: put mp3 files in
// public/music/<CODE>/ and write the path like '/music/TUR/song.mp3',
// or paste a direct link to an audio file.
export interface Track {
  title: string;
  artist: string;
  src: string;
}

export const music: Record<string, Track[]> = {
  // TUR: [{ title: 'Song name', artist: 'Artist', src: '/music/TUR/song.mp3' }],
};
