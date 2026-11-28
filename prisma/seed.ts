/* Seed de démonstration Alixco Luxe — données clairement identifiées comme démo. */
import { PrismaClient } from '@prisma/client'
import { hashPassword } from '../src/lib/auth'

const db = new PrismaClient()

const FONTS = ['Élégante (serif)', 'Moderne (sans)', 'Script (cursive)', 'Capitales']

async function main() {
  console.log('Seed Alixco Luxe — démarrage...')

  // Nettoyage (ordre respectant les dépendances)
  await db.orderEvent.deleteMany()
  await db.orderItem.deleteMany()
  await db.order.deleteMany()
  await db.session.deleteMany()
  await db.address.deleteMany()
  await db.review.deleteMany()
  await db.product.deleteMany()
  await db.category.deleteMany()
  await db.promoCode.deleteMany()
  await db.shippingRate.deleteMany()
  await db.testimonial.deleteMany()
  await db.customRequest.deleteMany()
  await db.newsletterSubscriber.deleteMany()
  await db.setting.deleteMany()
  await db.adminUser.deleteMany()
  await db.customer.deleteMany()

  // ---------------- Catégories ----------------
  const catData = [
    { name: 'Bijoux personnalisés', slug: 'bijoux', description: 'Bracelets, colliers et bagues gravés à votre nom : chaque pièce raconte votre histoire.', image: '/images/products/collier-pendentif.jpg', order: 1 },
    { name: 'Tableaux et décoration', slug: 'tableaux', description: 'Tableaux personnalisés, portraits sur photo et pièces décoratives uniques.', image: '/images/products/tableau-portrait.jpg', order: 2 },
    { name: 'Gravure et objets d\'art', slug: 'gravure', description: 'Gravure sur bois, métal, verre : vos messages gravés dans la matière.', image: '/images/products/plaque-bois.jpg', order: 3 },
    { name: 'Accessoires personnalisés', slug: 'accessoires', description: 'Tasses, porte-clés et accessoires du quotidien à votre image.', image: '/images/products/tasse-gravee.jpg', order: 4 },
    { name: 'Vêtements personnalisés', slug: 'vetements', description: 'T-shirts, tote bags et textiles personnalisés avec vos textes et motifs.', image: '/images/products/tshirt-perso.jpg', order: 5 },
    { name: 'Cadeaux personnalisés', slug: 'cadeaux', description: 'Des cadeaux qui marquent : coffrets et créations pensés pour émouvoir.', image: '/images/products/coffret-cadeau.jpg', order: 6 },
    { name: 'Créations artisanales', slug: 'creations', description: 'Objets d\'art faits main, pièces uniques façonnées dans notre atelier.', image: '/images/products/bougie-pot.jpg', order: 7 },
    { name: 'Collections exclusives', slug: 'collections', description: 'Éditions limitées et collections signature Alixco Luxe.', image: '/images/products/set-mariage.jpg', order: 8 },
    { name: 'Commandes sur mesure', slug: 'sur-mesure', description: 'Votre idée, notre savoir-faire : décrivez votre projet, nous le réalisons.', image: '/images/products/sur-mesure.jpg', order: 9 },
  ]
  const cats: Record<string, string> = {}
  for (const c of catData) {
    const created = await db.category.create({ data: c })
    cats[c.slug] = created.id
  }

  // ---------------- Produits ----------------
  type P = {
    name: string; slug: string; cat: string; basePrice: number; short: string; description: string;
    images: string[]; materials: string; dimensions: string; stock: number; availability: string;
    customizable: boolean; optionsConfig?: unknown[]; variants?: unknown[]; fabricationDays?: number;
    featured?: boolean; isNew?: boolean; bestSeller?: boolean; colors?: unknown[]; care?: string; salesCount?: number;
  }

  const products: P[] = [
    {
      name: 'Bracelet en cuir gravé « Mon Prénom »', slug: 'bracelet-cuir-grave', cat: 'bijoux', basePrice: 12000,
      short: 'Bracelet en cuir véritable avec plaque gravée à votre prénom.',
      description: 'Ce bracelet en cuir véritable est notre best-seller. La plaque métallique est gravée à la main dans notre atelier de Cotonou avec le prénom, les initiales ou le message de votre choix. Un cadeau intemporel, élégant et profondément personnel.',
      images: ['/images/products/bracelet-cuir.jpg', '/images/products/porte-cles.jpg'],
      materials: 'Cuir véritable pleine fleur, plaque en laiton doré ou acier inoxydable',
      dimensions: 'Longueur ajustable 18-22 cm, plaque 4 x 1,2 cm',
      stock: 15, availability: 'made_to_order', customizable: true, fabricationDays: 3,
      featured: true, bestSeller: true, isNew: true, salesCount: 48,
      colors: [
        { value: 'marron', label: 'Cuir marron' },
        { value: 'noir', label: 'Cuir noir' },
        { value: 'camel', label: 'Camel clair' },
      ],
      care: 'Éviter l\'eau prolongée et les parfums directement sur le cuir. Nourrir le cuir avec un baume adapté tous les 6 mois.',
      variants: [
        { id: 'finition', label: 'Finition de la plaque', required: true, choices: [
          { value: 'dore', label: 'Doré', priceDelta: 0 },
          { value: 'argent', label: 'Argenté', priceDelta: 0 },
          { value: 'rose', label: 'Or rose', priceDelta: 1500 },
        ] },
      ],
      optionsConfig: [
        { id: 'prenom', label: 'Prénom ou texte à graver', type: 'text', required: true, maxLength: 14, perCharPrice: 0, priceDelta: 1500, showPreview: true, help: 'Le texte sera gravé exactement comme saisi (majuscules/minuscules respectées).', placeholder: 'Ex. : Ismaël', previewDefaults: { color: '#C9A227', fontFamily: 'serif' } },
        { id: 'police', label: 'Police de gravure', type: 'select', required: true, choices: FONTS.map((f) => ({ value: f, label: f })) },
        { id: 'symbole', label: 'Petit symbole après le texte (facultatif)', type: 'symbol', choices: [
          { value: 'aucun', label: 'Aucun symbole' },
          { value: 'coeur', label: 'Cœur', priceDelta: 500 },
          { value: 'etoile', label: 'Étoile', priceDelta: 500 },
          { value: 'infini', label: 'Infini', priceDelta: 500 },
        ] },
        { id: 'message', label: 'Message gravé au dos (facultatif)', type: 'textarea', maxLength: 60, priceDelta: 2500, help: 'Gravure sur la seconde face : date, message secret, coordonnées…' },
      ],
    },
    {
      name: 'Collier pendentif gravé « Initiales & Date »', slug: 'collier-pendentif-grave', cat: 'bijoux', basePrice: 18000,
      short: 'Pendentif rond en acier inoxydable avec vos initiales et une date.',
      description: 'Un pendentif délicat en acier inoxydable doré, gravé de vos initiales entrelacées et d\'une date qui compte : naissance, mariage, rencontre. Ne noircit pas, ne s\'abîme pas avec le temps.',
      images: ['/images/products/collier-pendentif.jpg', '/images/products/bague-gravee.jpg'],
      materials: 'Acier inoxydable plaqué or 18 carats, chaîne 45 cm ajustable',
      dimensions: 'Pendentif 2 cm de diamètre, chaîne 45 cm + 5 cm',
      stock: 10, availability: 'made_to_order', customizable: true, fabricationDays: 4,
      featured: true, bestSeller: true, salesCount: 35,
      colors: [
        { value: 'or', label: 'Doré' },
        { value: 'argent', label: 'Argenté' },
      ],
      care: 'Retirer avant la douche et le sport. Nettoyer avec un chiffon doux.',
      variants: [
        { id: 'chaine', label: 'Longueur de chaîne', required: true, choices: [
          { value: '45', label: '45 cm', priceDelta: 0 },
          { value: '50', label: '50 cm', priceDelta: 1000 },
          { value: '60', label: '60 cm', priceDelta: 2000 },
        ] },
      ],
      optionsConfig: [
        { id: 'initiales', label: 'Initiales (2 à 3 lettres)', type: 'text', required: true, maxLength: 3, priceDelta: 2000, showPreview: true, placeholder: 'Ex. : A&M', previewDefaults: { color: '#B8860B', fontFamily: 'serif' } },
        { id: 'date', label: 'Date importante', type: 'date', required: false, priceDelta: 1500, help: 'Gravée au dos du pendentif au format JJ/MM/AAAA.' },
        { id: 'police', label: 'Police de gravure', type: 'select', required: true, choices: FONTS.map((f) => ({ value: f, label: f })) },
      ],
    },
    {
      name: 'Bague gravée « Message secret »', slug: 'bague-gravee-message', cat: 'bijoux', basePrice: 15000,
      short: 'Bague fine en argent avec message gravé à l\'intérieur.',
      description: 'Une bague discrète et raffinée : votre message personnel gravé à l\'intérieur de l\'anneau, visible de vous seul(e). Parfait pour les fiançailles, anniversaires ou simplement pour dire « je t\'aime » autrement.',
      images: ['/images/products/bague-gravee.jpg'],
      materials: 'Argent 925 rhodié',
      dimensions: 'Anneau fin 1,8 mm',
      stock: 8, availability: 'made_to_order', customizable: true, fabricationDays: 5,
      isNew: true, salesCount: 18,
      variants: [
        { id: 'taille', label: 'Taille de bague', required: true, choices: [
          { value: '48-50', label: '48 - 50' }, { value: '52-54', label: '52 - 54' },
          { value: '56-58', label: '56 - 58' }, { value: '60-62', label: '60 - 62', priceDelta: 500 },
        ] },
      ],
      optionsConfig: [
        { id: 'message', label: 'Message à graver (intérieur)', type: 'text', required: true, maxLength: 25, perCharPrice: 100, showPreview: true, placeholder: 'Ex. : Pour toujours', previewDefaults: { color: '#8A7B6C', fontFamily: 'cursive' } },
        { id: 'police', label: 'Police de gravure', type: 'select', required: true, choices: FONTS.map((f) => ({ value: f, label: f })) },
      ],
    },
    {
      name: 'Tableau portrait personnalisé sur photo', slug: 'tableau-portrait-personnalise', cat: 'tableaux', basePrice: 35000,
      short: 'Votre photo transformée en tableau peint à la main.',
      description: 'Envoyez-nous votre photographie préférée : notre artiste la peint à la main sur toile de lin, avec ou sans texte personnalisé. Un cadeau d\'exception pour immortaliser un visage, une famille, un souvenir.',
      images: ['/images/products/tableau-portrait.jpg', '/images/products/tableau-abstrait.jpg'],
      materials: 'Toile de lin, peinture acrylique et huile, châssis bois massif',
      dimensions: 'Format au choix : 30x40, 40x50, 50x70 ou 60x80 cm',
      stock: 0, availability: 'made_to_order', customizable: true, fabricationDays: 14,
      featured: true, bestSeller: true, salesCount: 22,
      care: 'Éviter la lumière directe du soleil et l\'humidité. Dépoussiérer avec un chiffon sec.',
      variants: [
        { id: 'format', label: 'Format de la toile', required: true, choices: [
          { value: '30x40', label: '30 x 40 cm', priceDelta: 0 },
          { value: '40x50', label: '40 x 50 cm', priceDelta: 8000 },
          { value: '50x70', label: '50 x 70 cm', priceDelta: 18000 },
          { value: '60x80', label: '60 x 80 cm', priceDelta: 30000 },
        ] },
        { id: 'orientation', label: 'Orientation', required: true, choices: [
          { value: 'portrait', label: 'Portrait (vertical)' },
          { value: 'paysage', label: 'Paysage (horizontal)' },
        ] },
      ],
      optionsConfig: [
        { id: 'photo', label: 'Votre photographie de référence', type: 'upload', required: true, priceDelta: 0, help: 'Formats acceptés : JPG, PNG. Choisissez une photo nette et bien éclairée.' },
        { id: 'citation', label: 'Texte ou citation à intégrer (facultatif)', type: 'textarea', maxLength: 120, priceDelta: 3000, placeholder: 'Ex. : La famille d\'abord' },
        { id: 'style', label: 'Style de rendu', type: 'select', required: true, choices: [
          { value: 'realiste', label: 'Réaliste' },
          { value: 'semi', label: 'Semi-réaliste', priceDelta: 0 },
          { value: 'popart', label: 'Pop art coloré', priceDelta: 4000 },
        ] },
        { id: 'instructions', label: 'Instructions particulières (facultatif)', type: 'textarea', maxLength: 300 },
      ],
    },
    {
      name: 'Tableau abstrait doré « Sahara »', slug: 'tableau-abstrait-dore', cat: 'tableaux', basePrice: 28000,
      short: 'Peinture abstraite à la feuille d\'or, pièce unique.',
      description: 'Création originale à la feuille d\'or et pigments terracotta. Chaque toile est unique et signée. Livrée avec certificat d\'authenticité de l\'atelier.',
      images: ['/images/products/tableau-abstrait.jpg'],
      materials: 'Toile de coton, feuille d\'or, pigments minéraux',
      dimensions: '50 x 70 cm',
      stock: 3, availability: 'in_stock', customizable: false, fabricationDays: 0,
      featured: true, isNew: true, salesCount: 9,
      care: 'Nettoyage à sec par professionnel uniquement.',
    },
    {
      name: 'Plaque murale gravée en bois', slug: 'plaque-murale-bois-gravee', cat: 'gravure', basePrice: 15000,
      short: 'Plaque en bois massif gravée : noms de famille, citation, blason.',
      description: 'Une plaque en bois massif gravée à la machine puis finie à la main. Idéale pour personnaliser une entrée, célébrer un mariage ou offrir un panneau de bienvenue unique.',
      images: ['/images/products/plaque-bois.jpg', '/images/products/sur-mesure.jpg'],
      materials: 'Bois massif (iroko ou teck), finition huilée naturelle',
      dimensions: '30 x 15 cm (épaisseur 2 cm) — autres formats sur demande',
      stock: 12, availability: 'made_to_order', customizable: true, fabricationDays: 5,
      salesCount: 27,
      variants: [
        { id: 'essence', label: 'Essence de bois', required: true, choices: [
          { value: 'iroko', label: 'Iroko', priceDelta: 0 },
          { value: 'teck', label: 'Teck', priceDelta: 3000 },
        ] },
      ],
      optionsConfig: [
        { id: 'texte', label: 'Texte à graver', type: 'text', required: true, maxLength: 30, priceDelta: 2000, showPreview: true, placeholder: 'Ex. : Famille ADJOVI', previewDefaults: { color: '#4A2E1F', fontFamily: 'serif' } },
        { id: 'police', label: 'Police de gravure', type: 'select', required: true, choices: FONTS.map((f) => ({ value: f, label: f })) },
        { id: 'motif', label: 'Motif décoratif', type: 'symbol', choices: [
          { value: 'aucun', label: 'Aucun motif' },
          { value: 'feuille', label: 'Feuille tropicale', priceDelta: 1500 },
          { value: 'coeur', label: 'Cœur', priceDelta: 1000 },
          { value: 'soleil', label: 'Soleil', priceDelta: 1500 },
        ] },
      ],
    },
    {
      name: 'Tasse gravée personnalisée', slug: 'tasse-gravee-personnalisee', cat: 'accessoires', basePrice: 6000,
      short: 'Tasse en céramique avec prénom et photo gravés.',
      description: 'La tasse du matin qui vous ressemble : prénom, petit message ou même votre photo gravés sur céramique de qualité. Passe au lave-vaisselle et au micro-ondes.',
      images: ['/images/products/tasse-gravee.jpg'],
      materials: 'Céramique blanche 330 ml, gravure laser',
      dimensions: 'Hauteur 9,5 cm, diamètre 8 cm — 330 ml',
      stock: 25, availability: 'in_stock', customizable: true, fabricationDays: 2,
      bestSeller: true, salesCount: 64,
      colors: [
        { value: 'blanc', label: 'Blanc ivoire' },
        { value: 'noir', label: 'Noir mat' },
      ],
      care: 'Lavable au lave-vaisselle. La gravure ne s\'efface pas.',
      optionsConfig: [
        { id: 'prenom', label: 'Prénom ou texte', type: 'text', required: true, maxLength: 15, priceDelta: 1000, showPreview: true, placeholder: 'Ex. : Awa', previewDefaults: { color: '#333333', fontFamily: 'cursive' } },
        { id: 'photo', label: 'Photo à graver (facultatif)', type: 'upload', priceDelta: 2500, help: 'JPG ou PNG, la photo sera gravée en noir et blanc.' },
        { id: 'emplacement', label: 'Emplacement de la gravure', type: 'select', required: true, choices: [
          { value: 'droite', label: 'Face droite' },
          { value: 'gauche', label: 'Face gauche (droitier)' },
          { value: 'deux', label: 'Deux faces', priceDelta: 1000 },
        ] },
      ],
    },
    {
      name: 'Porte-clés gravé « Cœur ou Infini »', slug: 'porte-cles-grave', cat: 'accessoires', basePrice: 4000,
      short: 'Porte-clés métal gravé, petit cadeau qui fait grand effet.',
      description: 'Un porte-clés élégant en métal avec disque gravé de vos initiales, un prénom ou un mini-message. Le cadeau parfait à glisser dans une enveloppe.',
      images: ['/images/products/porte-cles.jpg'],
      materials: 'Alliage zinc plaqué, anneau acier',
      dimensions: 'Disque 3 cm, chaîne 4 cm',
      stock: 40, availability: 'in_stock', customizable: true, fabricationDays: 2,
      isNew: true, salesCount: 51,
      optionsConfig: [
        { id: 'texte', label: 'Texte à graver', type: 'text', required: true, maxLength: 12, priceDelta: 800, showPreview: true, placeholder: 'Ex. : Maman', previewDefaults: { color: '#5A5A5A', fontFamily: 'sans-serif' } },
        { id: 'police', label: 'Police de gravure', type: 'select', required: true, choices: FONTS.map((f) => ({ value: f, label: f })) },
      ],
    },
    {
      name: 'T-shirt personnalisé premium', slug: 'tshirt-personnalise-premium', cat: 'vetements', basePrice: 9000,
      short: 'T-shirt coton bio avec votre texte, logo ou photo imprimés.',
      description: 'T-shirt 100 % coton peigné, impression haute durabilité de votre texte, logo ou photo. Du S au XXL, plusieurs couleurs au choix.',
      images: ['/images/products/tshirt-perso.jpg', '/images/products/totebag.jpg'],
      materials: '100 % coton peigné 180 g/m², impression numérique durable',
      dimensions: 'Du S au XXL — coupe unisexe',
      stock: 30, availability: 'made_to_order', customizable: true, fabricationDays: 3,
      featured: true, salesCount: 41,
      colors: [
        { value: 'blanc', label: 'Blanc' }, { value: 'noir', label: 'Noir' },
        { value: 'beige', label: 'Beige sable' }, { value: 'orange', label: 'Orange' },
      ],
      care: 'Laver à l\'envers à 30°C. Ne pas repasser sur l\'impression.',
      variants: [
        { id: 'taille', label: 'Taille', required: true, choices: [
          { value: 'S', label: 'S' }, { value: 'M', label: 'M' }, { value: 'L', label: 'L' },
          { value: 'XL', label: 'XL', priceDelta: 500 }, { value: 'XXL', label: 'XXL', priceDelta: 1000 },
        ] },
      ],
      optionsConfig: [
        { id: 'texte', label: 'Texte à imprimer (facultatif)', type: 'text', maxLength: 25, priceDelta: 1500, showPreview: true, placeholder: 'Ex. : Team Alixco', previewDefaults: { color: '#C9A227', fontFamily: 'sans-serif' } },
        { id: 'police', label: 'Police du texte', type: 'select', choices: FONTS.map((f) => ({ value: f, label: f })) },
        { id: 'logo', label: 'Logo ou image à imprimer (facultatif)', type: 'upload', priceDelta: 2500, help: 'PNG de préférence (fond transparent idéal), 5 Mo maximum.' },
        { id: 'emplacement', label: 'Emplacement', type: 'select', required: true, choices: [
          { value: 'poitrine', label: 'Poitrine (cœur)' },
          { value: 'centre', label: 'Centre poitrine' },
          { value: 'dos', label: 'Dos', priceDelta: 1000 },
        ] },
      ],
    },
    {
      name: 'Tote bag personnalisé en toile', slug: 'tote-bag-personnalise', cat: 'vetements', basePrice: 7000,
      short: 'Sac en toile de coton avec votre monogramme ou design.',
      description: 'Le tote bag écolo et chic : toile de coton épaisse, personnalisation de votre monogramme, citation ou illustration. Idéal cadeau ou usage quotidien.',
      images: ['/images/products/totebag.jpg'],
      materials: 'Toile de coton 320 g/m², coutures renforcées',
      dimensions: '38 x 42 cm, anses 30 cm',
      stock: 20, availability: 'made_to_order', customizable: true, fabricationDays: 3,
      salesCount: 30,
      optionsConfig: [
        { id: 'texte', label: 'Texte ou monogramme', type: 'text', required: true, maxLength: 20, priceDelta: 1200, showPreview: true, placeholder: 'Ex. : A. L.', previewDefaults: { color: '#2B2B2B', fontFamily: 'serif' } },
        { id: 'police', label: 'Police', type: 'select', required: true, choices: FONTS.map((f) => ({ value: f, label: f })) },
        { id: 'image', label: 'Illustration à ajouter (facultatif)', type: 'upload', priceDelta: 2000 },
      ],
    },
    {
      name: 'Coffret cadeau « Surprise personnalisée »', slug: 'coffret-cadeau-surprise', cat: 'cadeaux', basePrice: 25000,
      short: 'Coffret avec bracelet gravé, porte-clés, carte et bougie.',
      description: 'Notre coffret signature : un bracelet gravé au prénom choisi, un porte-clés assorti, une bougie artisanale et une carte calligraphiée avec votre message. Prêt à offrir, inoubliable à recevoir.',
      images: ['/images/products/coffret-cadeau.jpg', '/images/products/bougie-pot.jpg'],
      materials: 'Boîte rigide kraft et or, bracelet cuir, porte-clés métal, bougie soja 180 g',
      dimensions: 'Boîte 25 x 18 x 8 cm',
      stock: 10, availability: 'made_to_order', customizable: true, fabricationDays: 5,
      featured: true, bestSeller: true, salesCount: 33,
      optionsConfig: [
        { id: 'prenom', label: 'Prénom à graver sur le bracelet', type: 'text', required: true, maxLength: 14, priceDelta: 1500, showPreview: true, placeholder: 'Ex. : Nadège', previewDefaults: { color: '#C9A227', fontFamily: 'serif' } },
        { id: 'message', label: 'Message pour la carte calligraphiée', type: 'textarea', required: true, maxLength: 200, priceDelta: 0, placeholder: 'Ex. : Joyeux anniversaire mon amour…' },
        { id: 'parfum', label: 'Parfum de la bougie', type: 'select', required: true, choices: [
          { value: 'vanille', label: 'Vanille & karité' },
          { value: 'karite', label: 'Karité pur' },
          { value: 'agrumes', label: 'Agrumes du Golfe' },
        ] },
      ],
    },
    {
      name: 'Bougie artisanale en pot gravé', slug: 'bougie-artisanale-pot-grave', cat: 'creations', basePrice: 8000,
      short: 'Bougie soja coulée à la main, pot gravé à votre nom.',
      description: 'Cire de soja naturelle coulée à la main dans notre atelier, dans un pot en verre gravé de votre prénom ou message. 30 heures de diffusion douce.',
      images: ['/images/products/bougie-pot.jpg'],
      materials: 'Cire de soja naturelle, mèche coton, verre gravé, couvercle bois',
      dimensions: '180 g — 30 h de combustion',
      stock: 18, availability: 'in_stock', customizable: true, fabricationDays: 2,
      isNew: true, salesCount: 26,
      optionsConfig: [
        { id: 'texte', label: 'Texte gravé sur le pot', type: 'text', required: true, maxLength: 18, priceDelta: 1000, showPreview: true, placeholder: 'Ex. : Détente', previewDefaults: { color: '#7A6A55', fontFamily: 'cursive' } },
      ],
    },
    {
      name: 'Parure mariage gravée « Duo d\'Or »', slug: 'parure-mariage-duo-or', cat: 'collections', basePrice: 45000,
      short: 'Édition limitée : deux bracelets + deux pendentifs gravés assortis.',
      description: 'Collection exclusive Alixco Luxe pour les mariages : deux bracelets et deux pendentifs en plaqué or, gravés aux prénoms du couple et de la date de l\'union. Édition limitée, coffret prestige inclus.',
      images: ['/images/products/set-mariage.jpg', '/images/products/collier-pendentif.jpg'],
      materials: 'Plaqué or 18 carats, coffret bois laqué',
      dimensions: 'Bracelets 18-20 cm, pendentifs 2 cm',
      stock: 5, availability: 'made_to_order', customizable: true, fabricationDays: 10,
      featured: true, salesCount: 12,
      optionsConfig: [
        { id: 'prenom1', label: 'Prénom du/de la partenaire 1', type: 'text', required: true, maxLength: 14, priceDelta: 3000, showPreview: true, placeholder: 'Ex. : Alix', previewDefaults: { color: '#C9A227', fontFamily: 'serif' } },
        { id: 'prenom2', label: 'Prénom du/de la partenaire 2', type: 'text', required: true, maxLength: 14, priceDelta: 0, placeholder: 'Ex. : Koffi' },
        { id: 'date', label: 'Date de l\'union', type: 'date', required: true, priceDelta: 1500 },
      ],
    },
    {
      name: 'Création sur mesure — votre idée', slug: 'creation-sur-mesure', cat: 'sur-mesure', basePrice: 20000,
      short: 'Décrivez votre projet : nous le concevons et le réalisons pour vous.',
      description: 'Vous avez une idée précise ou une simple envie ? Ce produit vous permet de lancer une demande sur mesure. Après étude, nous vous envoyons un devis et un détail de réalisation. Le prix affiché est un minimum de départ, ajusté selon votre projet.',
      images: ['/images/products/sur-mesure.jpg'],
      materials: 'À définir ensemble selon votre projet',
      dimensions: 'À définir ensemble',
      stock: 0, availability: 'custom_only', customizable: true, fabricationDays: 15,
      optionsConfig: [
        { id: 'projet', label: 'Décrivez votre idée en quelques mots', type: 'textarea', required: true, maxLength: 500, help: 'Nous vous contacterons pour affiner le projet et vous envoyer un devis.' },
      ],
    },
  ]

  const productIds: Record<string, { id: string; basePrice: number; options: unknown[]; variants: unknown[]; cat: string; name: string; image: string; availability: string; fabricationDays: number }> = {}
  for (const p of products) {
    const created = await db.product.create({
      data: {
        name: p.name, slug: p.slug, shortDescription: p.short, description: p.description,
        basePrice: p.basePrice, images: JSON.stringify(p.images), materials: p.materials,
        dimensions: p.dimensions, colors: JSON.stringify(p.colors || []),
        variants: JSON.stringify(p.variants || []), stock: p.stock, availability: p.availability,
        customizable: p.customizable, optionsConfig: JSON.stringify(p.optionsConfig || []),
        fabricationDays: p.fabricationDays ?? 7,
        careInstructions: p.care || '',
        featured: !!p.featured, isNew: !!p.isNew, bestSeller: !!p.bestSeller,
        salesCount: p.salesCount || 0, categoryId: cats[p.cat],
      },
    })
    productIds[p.slug] = { id: created.id, basePrice: p.basePrice, options: p.optionsConfig || [], variants: p.variants || [], cat: p.cat, name: p.name, image: p.images[0], availability: p.availability, fabricationDays: p.fabricationDays ?? 7 }
  }

  // ---------------- Avis clients (approuvés) ----------------
  const reviews = [
    { slug: 'bracelet-cuir-grave', name: 'Mariam T.', rating: 5, text: 'Le bracelet gravé avec le prénom de ma fille est magnifique. Gravure nette, cuir de qualité. Livré à Cotonou en 3 jours.' },
    { slug: 'bracelet-cuir-grave', name: 'Rachid O.', rating: 5, text: 'Commandé depuis Niamey, très bien emballé. L\'aperçu de la gravure correspond bien au rendu final.' },
    { slug: 'tableau-portrait-personnalise', name: 'Fifi A.', rating: 5, text: 'Le portrait de ma mère a fait pleurer toute la famille. Un travail d\'artiste, vraiment.' },
    { slug: 'tasse-gravee-personnalisee', name: 'Brice K.', rating: 4, text: 'Belle tasse, gravure impeccable. J\'aurais aimé plus de choix de polices.' },
    { slug: 'coffret-cadeau-surprise', name: 'Sandra L.', rating: 5, text: 'Offert à ma meilleure amie pour son mariage : elle a adoré. La carte calligraphiée est une belle attention.' },
  ]
  for (const r of reviews) {
    await db.review.create({ data: { productId: productIds[r.slug].id, name: r.name, rating: r.rating, text: r.text, approved: true } })
  }
  await db.review.create({ data: { productId: productIds['bague-gravee-message'].id, name: 'Client Cotonou', rating: 5, text: 'Très satisfaite de ma bague gravée !', approved: false } })

  // ---------------- Témoignages ----------------
  const testimonials = [
    { name: 'Aïcha B.', city: 'Cotonou, Bénin', rating: 5, text: 'Alixco Luxe a transformé une simple photo en un tableau que toute la famille admire. Le suivi de commande est très rassurant.', featured: true },
    { name: 'Ismaël D.', city: 'Niamey, Niger', rating: 5, text: 'Mon bracelet gravé « Ismaël » est exactement comme dans l\'aperçu. Livraison rapide jusqu\'au Niger, je recommande.', featured: true, product: 'Bracelet en cuir gravé' },
    { name: 'Grâce K.', city: 'Lomé, Togo', rating: 5, text: 'Un service client à l\'écoute sur WhatsApp, un devis clair pour mon projet sur mesure. Résultat au-delà de mes attentes.', featured: true },
    { name: 'Koffi A.', city: 'Abidjan, Côte d\'Ivoire', rating: 4, text: 'Bonne expérience d\'ensemble. Délai de fabrication un peu long mais la qualité est au rendez-vous.', featured: false },
  ]
  for (const t of testimonials) await db.testimonial.create({ data: t })

  // ---------------- Livraison — zones Afrique de l'Ouest & Centrale ----------------
  // Structure : grandes villes desservies avec tarif dédié + tarif national de repli
  // (city = '' → toutes les villes du pays). L'atelier est à Cotonou (Bénin).
  type RateSeed = {
    country: string; city: string; zone: string; mode: string
    carrier: string; price: number; daysMin: number; daysMax: number
  }
  const r = (
    country: string, city: string, zone: string, mode: string,
    carrier: string, price: number, daysMin: number, daysMax: number,
  ): RateSeed => ({ country, city, zone, mode, carrier, price, daysMin, daysMax })

  const rates: RateSeed[] = [
    // — Bénin · Grand Cotonou (siège de l'atelier) —
    r('Bénin', 'Cotonou', 'benin', 'domicile', 'Livraison Alixco (moto)', 1000, 1, 2),
    r('Bénin', 'Cotonou', 'benin', 'express', 'Express moto', 2500, 0, 1),
    r('Bénin', 'Cotonou', 'benin', 'relais', 'Point relais Cotonou', 500, 1, 2),
    r('Bénin', 'Cotonou', 'benin', 'retrait', "Retrait à l'atelier", 0, 0, 0),
    // — Bénin · Grandes villes du Sud (périphérie de Cotonou) —
    r('Bénin', 'Porto-Novo', 'benin', 'domicile', 'Livraison Alixco (moto)', 1500, 1, 3),
    r('Bénin', 'Porto-Novo', 'benin', 'relais', 'Point relais Porto-Novo', 1000, 2, 3),
    r('Bénin', 'Abomey-Calavi', 'benin', 'domicile', 'Livraison Alixco (moto)', 1500, 1, 3),
    r('Bénin', 'Abomey-Calavi', 'benin', 'relais', 'Point relais Calavi', 1000, 2, 3),
    r('Bénin', 'Godomey', 'benin', 'domicile', 'Livraison Alixco (moto)', 1500, 1, 3),
    r('Bénin', 'Sèmè-Kpodji', 'benin', 'domicile', 'Livraison Alixco (moto)', 1500, 1, 3),
    r('Bénin', 'Ouidah', 'benin', 'domicile', 'Livraison Alixco (moto)', 1500, 1, 3),
    r('Bénin', 'Akpro-Missérété', 'benin', 'domicile', 'Livraison Alixco (moto)', 1500, 1, 3),
    r('Bénin', 'Adjarra', 'benin', 'domicile', 'Livraison Alixco (moto)', 1500, 1, 3),
    r('Bénin', 'Avrankou', 'benin', 'domicile', 'Livraison Alixco (moto)', 1500, 1, 3),
    r('Bénin', 'Allada', 'benin', 'domicile', 'Livraison Alixco (moto)', 1500, 2, 3),
    r('Bénin', 'Tori-Bossito', 'benin', 'domicile', 'Livraison Alixco (moto)', 1500, 2, 3),
    // — Bénin · Villes du Centre & du Nord —
    r('Bénin', 'Bohicon', 'benin', 'domicile', 'Transporteur partenaire', 2500, 2, 4),
    r('Bénin', 'Abomey', 'benin', 'domicile', 'Transporteur partenaire', 2500, 2, 4),
    r('Bénin', 'Lokossa', 'benin', 'domicile', 'Transporteur partenaire', 2500, 2, 4),
    r('Bénin', 'Savalou', 'benin', 'domicile', 'Transporteur partenaire', 2500, 2, 4),
    r('Bénin', 'Dassa-Zoumè', 'benin', 'domicile', 'Transporteur partenaire', 2500, 2, 4),
    r('Bénin', 'Savè', 'benin', 'domicile', 'Transporteur partenaire', 2500, 2, 5),
    r('Bénin', 'Parakou', 'benin', 'domicile', 'Transporteur partenaire', 3000, 3, 5),
    r('Bénin', 'Tchaourou', 'benin', 'domicile', 'Transporteur partenaire', 3000, 3, 5),
    r('Bénin', 'Nikki', 'benin', 'domicile', 'Transporteur partenaire', 3000, 3, 5),
    r('Bénin', 'Bembèrèkè', 'benin', 'domicile', 'Transporteur partenaire', 3000, 3, 6),
    r('Bénin', 'Kandi', 'benin', 'domicile', 'Transporteur partenaire', 3500, 4, 6),
    r('Bénin', 'Malanville', 'benin', 'domicile', 'Transporteur partenaire', 3500, 4, 6),
    r('Bénin', 'Natitingou', 'benin', 'domicile', 'Transporteur partenaire', 3500, 4, 6),
    r('Bénin', 'Djougou', 'benin', 'domicile', 'Transporteur partenaire', 3000, 3, 6),
    r('Bénin', 'Bassila', 'benin', 'domicile', 'Transporteur partenaire', 3000, 3, 6),
    // — Bénin · National (toutes les autres villes) —
    r('Bénin', '', 'benin', 'domicile', 'Transporteur partenaire', 3000, 3, 7),
    r('Bénin', '', 'benin', 'retrait', "Retrait à l'atelier", 0, 0, 0),
    // — Togo (sous-région directe) —
    r('Togo', 'Lomé', 'sous-region', 'domicile', 'Partenaire sous-région', 3000, 2, 4),
    r('Togo', 'Lomé', 'sous-region', 'relais', 'Point relais Lomé', 2500, 3, 5),
    r('Togo', 'Kara', 'sous-region', 'domicile', 'Partenaire sous-région', 4000, 3, 6),
    r('Togo', 'Sokodé', 'sous-region', 'domicile', 'Partenaire sous-région', 4000, 3, 6),
    r('Togo', 'Kpalimé', 'sous-region', 'domicile', 'Partenaire sous-région', 3500, 3, 5),
    r('Togo', '', 'sous-region', 'domicile', 'Partenaire sous-région', 4500, 3, 7),
    // — Niger —
    r('Niger', 'Niamey', 'sous-region', 'domicile', 'Partenaire sous-région', 4500, 4, 7),
    r('Niger', 'Niamey', 'sous-region', 'relais', 'Point relais Niamey', 3500, 4, 8),
    r('Niger', 'Maradi', 'sous-region', 'domicile', 'Partenaire sous-région', 5500, 5, 9),
    r('Niger', 'Zinder', 'sous-region', 'domicile', 'Partenaire sous-région', 5500, 5, 9),
    r('Niger', '', 'sous-region', 'domicile', 'Partenaire sous-région', 6000, 5, 10),
    // — Burkina Faso —
    r('Burkina Faso', 'Ouagadougou', 'sous-region', 'domicile', 'Partenaire sous-région', 4500, 4, 7),
    r('Burkina Faso', 'Ouagadougou', 'sous-region', 'relais', 'Point relais Ouaga', 3500, 4, 8),
    r('Burkina Faso', 'Bobo-Dioulasso', 'sous-region', 'domicile', 'Partenaire sous-région', 5000, 4, 8),
    r('Burkina Faso', '', 'sous-region', 'domicile', 'Partenaire sous-région', 5500, 5, 10),
    // — Ghana —
    r('Ghana', 'Accra', 'sous-region', 'domicile', 'Partenaire sous-région', 5000, 4, 8),
    r('Ghana', 'Kumasi', 'sous-region', 'domicile', 'Partenaire sous-région', 5500, 5, 9),
    r('Ghana', '', 'sous-region', 'domicile', 'Partenaire sous-région', 6000, 5, 10),
    // — Nigeria —
    r('Nigeria', 'Lagos', 'sous-region', 'domicile', 'Partenaire sous-région', 5500, 4, 8),
    r('Nigeria', 'Abuja', 'sous-region', 'domicile', 'Partenaire sous-région', 6000, 5, 9),
    r('Nigeria', 'Ibadan', 'sous-region', 'domicile', 'Partenaire sous-région', 6000, 5, 9),
    r('Nigeria', '', 'sous-region', 'domicile', 'Partenaire sous-région', 6500, 6, 10),
    // — Côte d'Ivoire (Afrique de l'Ouest) —
    r("Côte d'Ivoire", 'Abidjan', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 5500, 5, 9),
    r("Côte d'Ivoire", 'Abidjan', 'afrique-ouest', 'relais', 'Point relais Abidjan', 4500, 5, 10),
    r("Côte d'Ivoire", 'Yamoussoukro', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 6000, 5, 10),
    r("Côte d'Ivoire", 'Bouaké', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 6000, 5, 10),
    r("Côte d'Ivoire", '', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 6500, 5, 11),
    // — Sénégal —
    r('Sénégal', 'Dakar', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 6500, 5, 10),
    r('Sénégal', 'Dakar', 'afrique-ouest', 'relais', 'Point relais Dakar', 5500, 6, 11),
    r('Sénégal', 'Thiès', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 7000, 6, 11),
    r('Sénégal', 'Touba', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 7000, 6, 11),
    r('Sénégal', '', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 7500, 6, 12),
    // — Mali —
    r('Mali', 'Bamako', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 6000, 5, 9),
    r('Mali', 'Bamako', 'afrique-ouest', 'relais', 'Point relais Bamako', 5000, 6, 10),
    r('Mali', '', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 7000, 6, 12),
    // — Guinée & voisins —
    r('Guinée', 'Conakry', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 7000, 6, 11),
    r('Guinée', '', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 8000, 7, 13),
    r('Guinée-Bissau', 'Bissau', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 8000, 7, 12),
    r('Guinée-Bissau', '', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 8500, 7, 13),
    r('Gambie', 'Banjul', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 8500, 7, 12),
    r('Gambie', '', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 9000, 7, 14),
    r('Sierra Leone', 'Freetown', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 9000, 7, 13),
    r('Sierra Leone', '', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 9500, 8, 14),
    r('Liberia', 'Monrovia', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 9000, 7, 13),
    r('Liberia', '', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 9500, 8, 14),
    r('Mauritanie', 'Nouakchott', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 9500, 8, 14),
    r('Mauritanie', '', 'afrique-ouest', 'domicile', 'Partenaire sous-région', 10000, 8, 15),
    r('Cap-Vert', 'Praia', 'afrique-ouest', 'domicile', 'Transporteur aérien', 12000, 8, 15),
    r('Cap-Vert', '', 'afrique-ouest', 'domicile', 'Transporteur aérien', 13000, 9, 16),
    // — Afrique centrale —
    r('Cameroun', 'Douala', 'afrique-centrale', 'domicile', 'Partenaire sous-région', 7500, 6, 12),
    r('Cameroun', 'Yaoundé', 'afrique-centrale', 'domicile', 'Partenaire sous-région', 7500, 6, 12),
    r('Cameroun', '', 'afrique-centrale', 'domicile', 'Partenaire sous-région', 8500, 7, 14),
    r('Gabon', 'Libreville', 'afrique-centrale', 'domicile', 'Partenaire sous-région', 9000, 7, 14),
    r('Gabon', '', 'afrique-centrale', 'domicile', 'Partenaire sous-région', 10000, 8, 15),
    r('Congo', 'Brazzaville', 'afrique-centrale', 'domicile', 'Partenaire sous-région', 9000, 7, 14),
    r('Congo', 'Pointe-Noire', 'afrique-centrale', 'domicile', 'Partenaire sous-région', 9500, 8, 15),
    r('Congo', '', 'afrique-centrale', 'domicile', 'Partenaire sous-région', 10000, 8, 16),
    r('République démocratique du Congo', 'Kinshasa', 'afrique-centrale', 'domicile', 'Transporteur international', 10000, 8, 15),
    r('République démocratique du Congo', '', 'afrique-centrale', 'domicile', 'Transporteur international', 11000, 9, 16),
    r('Tchad', "N'Djaména", 'afrique-centrale', 'domicile', 'Transporteur international', 10000, 8, 15),
    r('Tchad', '', 'afrique-centrale', 'domicile', 'Transporteur international', 11000, 9, 17),
    r('République centrafricaine', 'Bangui', 'afrique-centrale', 'domicile', 'Transporteur international', 10500, 9, 16),
    r('République centrafricaine', '', 'afrique-centrale', 'domicile', 'Transporteur international', 11000, 9, 17),
    r('Guinée équatoriale', 'Malabo', 'afrique-centrale', 'domicile', 'Transporteur international', 9500, 8, 15),
    r('Guinée équatoriale', '', 'afrique-centrale', 'domicile', 'Transporteur international', 10000, 8, 16),
  ]
  for (const { zone, ...rest } of rates) {
    await db.shippingRate.create({ data: { ...rest, zone } })
  }

  // ---------------- Codes promo ----------------
  await db.promoCode.create({ data: { code: 'BIENVENUE10', type: 'percent', value: 10, minAmount: 10000, active: true, maxUses: 0 } })
  await db.promoCode.create({ data: { code: 'CADEAU2000', type: 'fixed', value: 2000, minAmount: 20000, active: true, maxUses: 100 } })

  // ---------------- Réglages ----------------
  const settings: Record<string, string> = {
    facebookUrl: 'https://www.facebook.com/AlixcoLuxe',
    instagramUrl: '',
    whatsappNumber: '', // à configurer par l'administrateur (numéro international sans +)
    contactEmail: 'contact@alixcoluxe.com',
    contactPhone: '',
    shopAddress: 'Atelier Alixco Luxe — Cotonou, Bénin',
    announcement: 'Livraison Cotonou · Lomé · Abidjan · Dakar · Niamey & partout en Afrique — Frais de port offerts dès 50 000 FCFA au Bénin',
    mobileMoneyInfo: 'Paiement par Mobile Money (MTN MoMo / Moov Money). Les instructions de paiement vous sont communiquées après la commande ; la commande est confirmée à réception du paiement.',
    bankTransferInfo: '',
    codEnabled: 'false',
    cardsEnabled: 'false',
    freeShippingThreshold: '50000',
    freeShippingCountry: 'Bénin',
    demoData: 'false',
  }
  for (const [key, value] of Object.entries(settings)) {
    await db.setting.create({ data: { key, value } })
  }

  // ---------------- Admin ----------------
  await db.adminUser.create({ data: { username: 'admin', passwordHash: hashPassword('alixco-admin') } })

  // ---------------- Client de démonstration ----------------
  await db.customer.create({
    data: {
      email: 'client@demo.bj', passwordHash: hashPassword('client-demo'),
      name: 'Cliente Démo', phone: '+229 00 00 00 00',
    },
  })

  // ---------------- Newsletter (démo) ----------------
  await db.newsletterSubscriber.create({ data: { email: 'fan.alixco@demo.bj' } })

  const counts = {
    categories: await db.category.count(),
    products: await db.product.count(),
    rates: await db.shippingRate.count(),
    testimonials: await db.testimonial.count(),
  }
  console.log('Seed terminé :', counts)
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(async () => { await db.$disconnect() })
