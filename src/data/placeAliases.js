const places = [
  // Londres
  { canonical: 'Elizabeth Tower, London, United Kingdom', aliases: ['big ben', 'elizabeth tower', 'relogio big ben'] },
  { canonical: 'Tower Bridge, London, United Kingdom', aliases: ['tower bridge', 'ponte tower bridge', 'ponte da torre de londres'] },
  { canonical: 'Tower of London, London, United Kingdom', aliases: ['tower of london', 'torre de londres'] },
  { canonical: 'London Eye, London, United Kingdom', aliases: ['london eye', 'olho de londres', 'roda gigante de londres'] },
  { canonical: 'Buckingham Palace, London, United Kingdom', aliases: ['buckingham palace', 'palacio de buckingham'] },

  // Paris
  { canonical: 'Tour Eiffel Paris', city: 'Paris', aliases: ['torre eiffel', 'torre eiffel paris', 'tour eiffel', 'eiffel tower'] },
  { canonical: 'Notre-Dame Cathedral, Paris, France', aliases: ['notre dame', 'notre-dame', 'notre dame de paris', 'catedral notre dame'] },
  { canonical: 'Louvre Museum, Paris, France', aliases: ['museu do louvre', 'musee du louvre', 'louvre museum'] },
  { canonical: 'Arc de Triomphe, Paris, France', aliases: ['arco do triunfo de paris', 'arc de triomphe'] },
  { canonical: 'Sacré-Cœur, Paris, France', aliases: ['sacre coeur', 'basilica do sacre coeur', 'basilique du sacre coeur'] },

  // Roma
  { canonical: 'Colosseum, Rome, Italy', aliases: ['coliseu de roma', 'colosseo', 'colosseum', 'coliseo romano'] },
  { canonical: 'Trevi Fountain, Rome, Italy', aliases: ['fontana di trevi', 'fonte de trevi', 'trevi fountain'] },
  { canonical: 'Pantheon, Rome, Italy', aliases: ['panteao de roma', 'pantheon roma', 'pantheon rome'] },
  { canonical: 'Spanish Steps, Rome, Italy', aliases: ['escadaria da praca da espanha', 'scalinata di trinità dei monti', 'spanish steps'] },
  { canonical: 'Vatican Museums, Vatican City', aliases: ['museus do vaticano', 'musei vaticani', 'vatican museums'] },

  // Milão
  { canonical: 'Duomo di Milano, Milan, Italy', aliases: ['duomo de milao', 'catedral de milao', 'milan cathedral'] },
  { canonical: 'Galleria Vittorio Emanuele II, Milan, Italy', aliases: ['galeria vittorio emanuele', 'galleria vittorio emanuele ii'] },
  { canonical: 'Santa Maria delle Grazie, Milan, Italy', aliases: ['santa maria delle grazie', 'igreja da ultima ceia', 'the last supper milan'] },

  // Pisa
  { canonical: 'Leaning Tower of Pisa, Pisa, Italy', aliases: ['torre de pisa', 'torre inclinada de pisa', 'torre pendente di pisa'] },
  { canonical: 'Piazza dei Miracoli, Pisa, Italy', aliases: ['praca dos milagres de pisa', 'piazza dei miracoli', 'campo dei miracoli'] },

  // Amsterdã
  { canonical: 'Anne Frank House, Amsterdam, Netherlands', aliases: ['casa de anne frank', 'anne frank huis', 'anne frank house'] },
  { canonical: 'Rijksmuseum, Amsterdam, Netherlands', aliases: ['rijksmuseum', 'museu rijksmuseum'] },
  { canonical: 'Van Gogh Museum, Amsterdam, Netherlands', aliases: ['museu van gogh', 'van gogh museum'] },
  { canonical: 'Dam Square, Amsterdam, Netherlands', aliases: ['praca dam', 'dam square', 'de dam amsterdam'] },

  // Suíça: sugestão de bate-volta saindo de Milão
  { canonical: 'Lugano, Switzerland', aliases: ['lugano', 'lugano suica', 'lugano switzerland'] },
  { canonical: 'Lake Lugano, Lugano, Switzerland', aliases: ['lago de lugano', 'lago di lugano', 'lake lugano'] },
  { canonical: 'Parco Ciani, Lugano, Switzerland', aliases: ['parque ciani', 'parco ciani lugano'] },
];

const normalize = (text) => text.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const aliases = new Map(places.flatMap(({ canonical, city, aliases: names }) => {
  const parts = canonical.split(',').map((part) => part.trim());
  const canonicalCity = city || (parts.length >= 3 ? parts[parts.length - 2] : '');
  return names.flatMap((name) => [name, ...(canonicalCity ? [`${name} ${canonicalCity}`, `${name}, ${canonicalCity}`] : [])]
    .map((alias) => [normalize(alias), canonical]));
}));

export const getCanonicalPlaceQuery = (query, city = '') => {
  const text = normalize(query);
  const exact = aliases.get(text);
  if (exact || typeof city !== 'string' || !city.trim()) return exact;
  const suffix = ` ${normalize(city)}`;
  if (!text.endsWith(suffix)) return undefined;
  return aliases.get(text.slice(0, -suffix.length).replace(/,\s*$/, ''));
};
