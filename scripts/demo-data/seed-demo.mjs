// Carga datos de demostración (emprendedores, aventureros, actividades con foto, reseñas y
// favoritos) en un backend de AventuraPE usando su propia API.
//
// Uso:
//   npm run seed:demo                                   -> backend local en http://localhost:8080
//   API_URL=http://localhost:18080/api/v1 npm run seed:demo
//
// Es seguro repetirlo: lo que ya existe (usuarios o actividades con el mismo nombre) se salta.
// Por seguridad solo acepta backends en localhost; para otro servidor hay que pasar
// --permitir-remoto a propósito, porque los datos quedan guardados de verdad.

import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const API = (process.env.API_URL || 'http://localhost:8080/api/v1').replace(/\/$/, '');
const PASSWORD = process.env.SEED_PASSWORD || 'Demo#2026pe';
const here = path.dirname(fileURLToPath(import.meta.url));

const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(API + '/');
if (!isLocal && !process.argv.includes('--permitir-remoto')) {
  console.error(`El backend ${API} no es local. Si de verdad quieres llenarlo con datos de demostración, agrega --permitir-remoto.`);
  process.exit(1);
}

// ---------- Datos ----------

const entrepreneurs = ['paracas_adventures', 'andes_extremo', 'costa_viva'];
const adventurers = ['sofia_aventurera', 'diego_trek', 'valeria_mar', 'mateo_andes', 'lucia_viajera'];

const activities = [
  {
    owner: 'paracas_adventures', image: 'kayak-paracas.jpg', cost: 85, timeDuration: 120, cantPeople: 8,
    nameActivity: 'Kayak en la bahía de Paracas',
    description: 'Rema junto a los acantilados de la Reserva Nacional de Paracas mientras lobos marinos y aves guaneras te acompañan. Incluye kayak doble, chaleco, guía bilingüe y una parada para nadar en una playa escondida. Apto para principiantes.',
    reviews: [
      ['sofia_aventurera', 5, 'Los guías fueron muy atentos y vimos lobos marinos a pocos metros. El agua estaba tranquila y el equipo, en buen estado.'],
      ['diego_trek', 4, 'Hermoso paisaje y buena organización. El bus de regreso salió con media hora de retraso.'],
      ['valeria_mar', 5, 'Mi primera vez en kayak y me sentí segura todo el tiempo. La parada en la playa fue lo mejor.'],
      ['lucia_viajera', 4, 'Muy recomendable para ir en familia. Lleven bloqueador, el sol pega fuerte.']
    ]
  },
  {
    owner: 'paracas_adventures', image: 'islas-ballestas.jpg', cost: 60, timeDuration: 150, cantPeople: 20,
    nameActivity: 'Lancha a las Islas Ballestas',
    description: 'Navega hasta las Islas Ballestas para ver de cerca pingüinos de Humboldt, lobos marinos y miles de aves. En el camino pasarás frente al Candelabro, el misterioso geoglifo de la península. Salidas a las 8 y 10 a. m. desde el muelle El Chaco.',
    reviews: [
      ['valeria_mar', 5, 'Nunca había visto tantos lobos marinos juntos. El guía explicó todo con mucha paciencia.'],
      ['mateo_andes', 4, 'Vale cada sol. Hace frío en la lancha, lleven casaca cortaviento.'],
      ['sofia_aventurera', 5, 'Puntuales y muy ordenados. Los pingüinos se roban el show.']
    ]
  },
  {
    owner: 'paracas_adventures', image: 'sandboard-huacachina.jpg', cost: 70, timeDuration: 120, cantPeople: 10,
    nameActivity: 'Sandboard y buggies en Huacachina',
    description: 'Sube a toda velocidad por las dunas más altas de la costa en un buggy tubular y baja deslizándote en sandboard. Terminamos viendo el atardecer sobre el oasis de Huacachina. Incluye tabla, lentes y conductor certificado.',
    reviews: [
      ['diego_trek', 5, 'Adrenalina pura. El conductor del buggy es un crack y el atardecer es de postal.'],
      ['lucia_viajera', 5, 'La mejor tarde del viaje. Las tablas estaban bien enceradas y hay bajadas para todos los niveles.'],
      ['mateo_andes', 4, 'Muy divertido. Entra arena por todos lados, lleven pañoleta.']
    ]
  },
  {
    owner: 'andes_extremo', image: 'rafting-urubamba.jpg', cost: 150, timeDuration: 180, cantPeople: 8,
    nameActivity: 'Rafting en el río Urubamba',
    description: 'Desciende 12 kilómetros de rápidos de clase III en pleno Valle Sagrado, con guías certificados y kayak de seguridad. Incluye traje de neopreno, casco, chaleco, charla técnica y almuerzo campestre al terminar. Edad mínima: 12 años.',
    reviews: [
      ['mateo_andes', 5, 'Adrenalina pura y cero sustos: los guías dan una charla de seguridad muy clara antes de entrar al río.'],
      ['sofia_aventurera', 5, 'Ideal para ir con amigos. Terminamos empapados y felices.'],
      ['diego_trek', 4, 'Excelente experiencia. El almuerzo fue sencillo pero rico.']
    ]
  },
  {
    owner: 'andes_extremo', image: 'laguna-69.jpg', cost: 120, timeDuration: 600, cantPeople: 12,
    nameActivity: 'Trekking a la Laguna 69',
    description: 'Caminata de día completo por el Parque Nacional Huascarán hasta una laguna turquesa a 4 600 metros, al pie del nevado Chacraraju. Incluye transporte desde Huaraz, guía de montaña y botiquín con oxígeno. Exigente: se recomienda aclimatarse dos días antes.',
    reviews: [
      ['diego_trek', 5, 'El color de la laguna no parece real. La subida final es dura, pero el guía marcó un ritmo perfecto.'],
      ['mateo_andes', 4, 'Muy exigente por la altura. Háganle caso a la recomendación de aclimatarse.'],
      ['lucia_viajera', 3, 'El paisaje es increíble, pero me faltó aire en el último tramo y el grupo iba muy rápido para mí.'],
      ['sofia_aventurera', 5, 'Un antes y un después. Lleven agua, snacks y varias capas de ropa.']
    ]
  },
  {
    owner: 'andes_extremo', image: 'vinicunca.jpg', cost: 110, timeDuration: 540, cantPeople: 14,
    nameActivity: 'Montaña de Siete Colores (Vinicunca)',
    description: 'Sal de Cusco de madrugada para caminar hasta los 5 036 metros y ver las franjas de colores de Vinicunca antes de que llegue la multitud. Incluye desayuno, almuerzo, bastones de trekking y guía. Opcional: alquiler de caballo en la subida.',
    reviews: [
      ['lucia_viajera', 5, 'Llegamos temprano y casi no había gente. Las fotos salen espectaculares.'],
      ['valeria_mar', 4, 'Precioso, aunque el frío de la madrugada es intenso. El desayuno caliente ayuda mucho.'],
      ['mateo_andes', 4, 'Bien organizado. La altura se siente, vayan a su ritmo.']
    ]
  },
  {
    owner: 'andes_extremo', image: 'bici-maras-moray.jpg', cost: 135, timeDuration: 300, cantPeople: 6,
    nameActivity: 'Bicicleta de montaña por Maras y Moray',
    description: 'Pedalea por caminos de tierra entre los andenes circulares de Moray y las salineras de Maras, con el nevado Chicón de fondo. Ruta de 28 kilómetros, casi toda en bajada. Incluye bicicleta de doble suspensión, casco, guantes y camioneta de apoyo.',
    reviews: [
      ['diego_trek', 5, 'Las bicis estaban impecables y la bajada a las salineras es una maravilla.'],
      ['sofia_aventurera', 4, 'Ruta muy linda y nada técnica. La camioneta de apoyo da tranquilidad.']
    ]
  },
  {
    owner: 'andes_extremo', image: 'colca-condor.jpg', cost: 180, timeDuration: 720, cantPeople: 10,
    nameActivity: 'Vuelo del cóndor en el Cañón del Colca',
    description: 'Visita el mirador Cruz del Cóndor a la hora en que los cóndores aprovechan las corrientes térmicas para remontar el cañón. El recorrido sigue con una caminata corta por terrazas preincas y baños termales en Chivay. Salida desde Arequipa.',
    reviews: [
      ['valeria_mar', 5, 'Ver pasar un cóndor a diez metros no se olvida. Los baños termales al final son un premio.'],
      ['lucia_viajera', 4, 'Día largo pero vale la pena. Se madruga bastante.'],
      ['mateo_andes', 5, 'El guía conocía cada rincón del cañón. Vimos al menos ocho cóndores.']
    ]
  },
  {
    owner: 'andes_extremo', image: 'escalada-hatun-machay.jpg', cost: 160, timeDuration: 360, cantPeople: 6,
    nameActivity: 'Escalada en roca en Hatun Machay',
    description: 'Jornada de escalada deportiva en el bosque de piedras de Hatun Machay, con vías desde 5a para quienes empiezan. Incluye arnés, casco, pies de gato, cuerdas e instructor con certificación. Grupos pequeños para que escales más y esperes menos.',
    reviews: [
      ['mateo_andes', 5, 'Instructor de primera, muy pendiente de la seguridad. Hice mi primera vía de 6a.'],
      ['diego_trek', 4, 'Lugar mágico. El camino de acceso es largo y con baches.']
    ]
  },
  {
    owner: 'costa_viva', image: 'parapente-miraflores.jpg', cost: 260, timeDuration: 20, cantPeople: 1,
    nameActivity: 'Parapente sobre la Costa Verde',
    description: 'Vuela en tándem con un piloto profesional sobre los acantilados de Miraflores, el faro y el Pacífico. El vuelo dura entre 10 y 15 minutos e incluye video en alta definición. Sujeto a condiciones de viento; reprogramación sin costo.',
    reviews: [
      ['sofia_aventurera', 5, 'Diez minutos que parecen un sueño. El piloto transmite mucha calma.'],
      ['valeria_mar', 5, 'Le tenía miedo a las alturas y lo disfruté de principio a fin.'],
      ['lucia_viajera', 3, 'El vuelo es lindo pero corto para el precio, y esperamos una hora a que hubiera viento.']
    ]
  },
  {
    owner: 'costa_viva', image: 'surf-mancora.jpg', cost: 90, timeDuration: 90, cantPeople: 5,
    nameActivity: 'Clases de surf en Máncora',
    description: 'Aprende a pararte en la tabla en las olas largas y cálidas de Máncora. Clase con instructor en el agua, tabla de espuma, licra y fotos de tu sesión. Grupos de máximo cinco personas, para todos los niveles.',
    reviews: [
      ['valeria_mar', 5, 'Me paré en la tabla en la primera clase. El agua es tibia y el instructor, un sol.'],
      ['sofia_aventurera', 5, 'Grupos pequeños de verdad. Las fotos de la sesión son un gran detalle.'],
      ['diego_trek', 4, 'Muy buena clase. En temporada alta hay bastante gente en el agua.']
    ]
  },
  {
    owner: 'costa_viva', image: 'camping-marcahuasi.jpg', cost: 140, timeDuration: 1440, cantPeople: 12,
    nameActivity: 'Campamento bajo las estrellas en Marcahuasi',
    description: 'Dos días en la meseta de Marcahuasi, a 4 000 metros: caminata entre figuras de piedra, fogata y uno de los cielos más limpios cerca de Lima. Incluye transporte, carpa para dos, cena caliente y desayuno. Lleva bolsa de dormir para frío.',
    reviews: []
  }
];

// favoritos que le dan un perfil de gustos a cada aventurero (para las recomendaciones)
const favorites = {
  sofia_aventurera: ['Kayak en la bahía de Paracas', 'Clases de surf en Máncora', 'Lancha a las Islas Ballestas'],
  diego_trek: ['Trekking a la Laguna 69', 'Bicicleta de montaña por Maras y Moray'],
  valeria_mar: ['Clases de surf en Máncora', 'Parapente sobre la Costa Verde'],
  mateo_andes: ['Rafting en el río Urubamba', 'Escalada en roca en Hatun Machay']
};

// ---------- Llamadas a la API ----------

async function call(method, route, body, token) {
  const response = await fetch(API + route, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await response.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  return { status: response.status, ok: response.ok, data };
}

const sessions = {};

async function ensureUser(username, role) {
  let signIn = await call('POST', '/authentication/sign-in', { username, password: PASSWORD });
  let created = false;
  if (!signIn.ok) {
    const signUp = await call('POST', '/authentication/sign-up', {
      username, password: PASSWORD, email: `${username}@demo.aventurape.pe`, roles: [role]
    });
    if (!signUp.ok) throw new Error(`No se pudo crear ${username} (HTTP ${signUp.status}). Si ya existía con otra contraseña, define SEED_PASSWORD.`);
    created = true;
    signIn = await call('POST', '/authentication/sign-in', { username, password: PASSWORD });
  }
  if (!signIn.ok) throw new Error(`No se pudo iniciar sesión como ${username} (HTTP ${signIn.status}).`);
  sessions[username] = { id: signIn.data.id, token: signIn.data.token };
  return created;
}

async function imageAsDataUri(file) {
  const bytes = await readFile(path.join(here, 'images', file));
  return `data:image/jpeg;base64,${bytes.toString('base64')}`;
}

// ---------- Carga ----------

console.log(`Cargando datos de demostración en ${API}\n`);

let newUsers = 0;
for (const username of entrepreneurs) newUsers += await ensureUser(username, 'ROLE_ENTREPRENEUR');
for (const username of adventurers) newUsers += await ensureUser(username, 'ROLE_ADVENTUROUS');
console.log(`Usuarios: ${newUsers} creados, ${entrepreneurs.length + adventurers.length - newUsers} ya existían.`);

const anyToken = sessions[adventurers[0]].token;
const existing = await call('GET', '/publication/all-publications', undefined, anyToken);
if (!existing.ok) throw new Error(`No se pudo leer el catálogo (HTTP ${existing.status}).`);
const idByName = new Map(existing.data.map(p => [p.nameActivity, p.Id ?? p.id]));

let newActivities = 0;
let newReviews = 0;
for (const activity of activities) {
  if (idByName.has(activity.nameActivity)) continue;
  const { reviews, owner, image, ...fields } = activity;
  const created = await call('POST', '/publication/create-publication',
    { ...fields, image: await imageAsDataUri(image) }, sessions[owner].token);
  if (!created.ok) throw new Error(`No se pudo crear "${activity.nameActivity}" (HTTP ${created.status}).`);
  const id = created.data.Id ?? created.data.id;
  idByName.set(activity.nameActivity, id);
  newActivities++;

  for (const [username, rating, content] of reviews) {
    const review = await call('POST', `/publication/${id}/add-comment`,
      { publicationId: id, content, rating, adventureId: sessions[username].id }, sessions[username].token);
    if (review.ok) newReviews++;
    else console.warn(`  Reseña de ${username} en "${activity.nameActivity}" rechazada (HTTP ${review.status}).`);
  }
}
console.log(`Actividades: ${newActivities} creadas con foto, ${activities.length - newActivities} ya existían.`);
console.log(`Reseñas: ${newReviews} creadas.`);

let newFavorites = 0;
for (const [username, names] of Object.entries(favorites)) {
  const session = sessions[username];
  const current = await call('GET', `/favorite-publications/getFavoritePublicationByProfileId/${session.id}`, undefined, session.token);
  const already = new Set((current.ok ? current.data : []).map(f => f.publicationId));
  for (const name of names) {
    const id = idByName.get(name);
    if (!id || already.has(id)) continue;
    const favorite = await call('POST', '/favorite-publications/create-favorite-publication', { publicationId: id }, session.token);
    if (favorite.ok) newFavorites++;
  }
}
console.log(`Favoritos: ${newFavorites} creados.`);

console.log(`\nListo. Para probar, entra con (contraseña: ${PASSWORD}):`);
console.log('  Aventurera con favoritos y reseñas: sofia_aventurera');
console.log('  Emprendedor con seis actividades:   andes_extremo');
