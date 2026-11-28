import { useMemo } from 'react';
import { careerArtSVG } from '../utils/careerArt';
import './PlayerPhoto.css';

// A player's photo from Wikimedia Commons, where a usable free-licence one
// exists (public/data/player_photos.json, built by
// scripts/build_player_photos.py). Anything else, including a photo that
// fails to load, falls back to the player's career art (utils/careerArt.js).
//
// `photo` is [file, author, licence, licence url, publicDomain, storage path, width].

const COMMONS = 'https://commons.wikimedia.org/wiki/';
const MEDIA = 'https://upload.wikimedia.org/wikipedia/commons/';
const THUMB = 330;   // one of Wikimedia's standard thumbnail widths; covers the frame at 2x
const page = file => `${COMMONS}File:${encodeURIComponent(file.replace(/ /g, '_'))}`;

// Direct address of the image on Wikimedia's media server. A thumbnail cannot
// be wider than its original, so narrow originals are used as they are.
function src([file, , , , , path, width]) {
  const f = encodeURIComponent(file.replace(/ /g, '_'));
  return width > THUMB ? `${MEDIA}thumb/${path}/${f}/${THUMB}px-${f}` : `${MEDIA}${path}/${f}`;
}

// The parent decides whether there is a photo (and drops it if it fails to
// load, via onFail), so the picture and its credit always appear together.
export function PlayerPhoto({ name, team, photo, seasons, onFail }) {
  const art = useMemo(() => (photo ? null : careerArtSVG({ name, team, seasons })), [photo, name, team, seasons]);
  if (!photo) return <span className="pphoto pphoto-art" dangerouslySetInnerHTML={{ __html: art }} />;
  return (
    <span className="pphoto">
      <img src={src(photo)} alt={`Photo of ${name}`} width="132" height="176" decoding="async"
        referrerPolicy="no-referrer-when-downgrade" onError={() => onFail?.(photo[0])} />
    </span>
  );
}

// The credit the licence asks for: author, licence, source, and that the
// image is shown altered (cropped to the frame, in greyscale).
export function PhotoCredit({ photo }) {
  if (!photo) return (
    <p className="pphoto-credit">
      Career art: one ring for each season, longer for a higher REIGN. The gold ring is the peak.
    </p>
  );
  const [file, author, licence, licenceUrl, publicDomain] = photo;
  return (
    <p className="pphoto-credit">
      Photo: {author}, {licenceUrl && !publicDomain
        ? <a href={licenceUrl} target="_blank" rel="noopener noreferrer license">{licence}</a>
        : licence.toLowerCase() === 'public domain' ? 'public domain' : licence}
      , via <a href={page(file)} target="_blank" rel="noopener noreferrer">Wikimedia Commons</a>.
      {' '}Cropped and shown in greyscale.
    </p>
  );
}
