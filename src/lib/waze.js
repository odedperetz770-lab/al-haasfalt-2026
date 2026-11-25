export function generateWazeUrl({ address, city, latitude, longitude, name }) {
  if (latitude && longitude && !isNaN(latitude) && !isNaN(longitude)) {
    return `https://waze.com/ul?ll=${latitude},${longitude}&navigate=yes`;
  }
  if (address && city) {
    const q = name ? `${name}, ${address}, ${city}` : `${address}, ${city}`;
    return `https://waze.com/ul?q=${encodeURIComponent(q)}&navigate=yes`;
  }
  return null;
}
