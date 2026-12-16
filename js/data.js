/**
 * NapNow Store Configuration, Categories, Delivery Zones, Real Product Photos & Seed Orders
 */
(function (global) {
  'use strict';

  const STORE_CONFIG = {
    name: 'NapNow',
    tagline: 'Your Daily Needs, In No Time.',
    serviceArea: 'Campierganj & Nearby Areas',
    hoursLabel: '8 AM – 9 PM',
    deliveryEta: '30 – 60 Mins',
    whatsappNumber: '918814956466',
    whatsappDisplay: '+91 88149 56466',
    catalogueUrl: 'https://wa.me/c/918814956466',
    queryPhone: '9235065272',
    freeDeliveryThreshold: 599,
    launchOfferTitle: 'SPECIAL LAUNCH OFFER: First 5 Orders — FREE DELIVERY!',
    defaultAdminPassword: 'napnow2026'
  };

  const DELIVERY_TIERS = [
    {
      id: 'launch',
      label: 'First 5 Orders (Launch Offer)',
      shortLabel: 'Launch Offer • Free',
      distance: 'Within 6 KM',
      fee: 0,
      freeOnMin: true,
      badge: '🎉 FREE'
    },
    {
      id: 'zone_2_4',
      label: 'Standard Delivery (2 – 4 KM)',
      shortLabel: '2 – 4 KM • ₹15',
      distance: '2 – 4 KM',
      fee: 15,
      freeOnMin: true,
      badge: '₹15'
    },
    {
      id: 'zone_4_6',
      label: 'Extended Delivery (4 – 6 KM)',
      shortLabel: '4 – 6 KM • ₹20',
      distance: '4 – 6 KM',
      fee: 20,
      freeOnMin: true,
      badge: '₹20'
    }
  ];

  const LANDMARKS = [
    { name: 'Campierganj Main Market', defaultTier: 'zone_2_4' },
    { name: 'Campierganj Station Road', defaultTier: 'zone_2_4' },
    { name: 'Chowk Bazar, Campierganj', defaultTier: 'zone_2_4' },
    { name: 'Bus Stand & Tehsil Road', defaultTier: 'zone_2_4' },
    { name: 'Peppeganj Road Area', defaultTier: 'zone_4_6' },
    { name: 'Jungle Kauria Side (Within 6 KM)', defaultTier: 'zone_4_6' }
  ];

  const CATEGORIES = [
    { id: 'all', name: 'All Needs', icon: '⚡', accent: '#111214' },
    { id: 'grocery', name: 'Grocery', icon: '🛒', accent: '#D97706' },
    { id: 'fruits', name: 'Fruits', icon: '🍎', accent: '#DC2626' },
    { id: 'vegetables', name: 'Vegetables', icon: '🥦', accent: '#16A34A' },
    { id: 'dairy', name: 'Dairy', icon: '🥛', accent: '#2563EB' },
    { id: 'bakery', name: 'Bakery', icon: '🥐', accent: '#EA580C' },
    { id: 'stationery', name: 'Stationery', icon: '✏️', accent: '#4F46E5' }
  ];

  const PRODUCTS = [
    // GROCERY
    {
      id: 'gr-atta',
      category: 'grocery',
      name: 'Aashirvaad Superior MP Chakki Atta',
      unit: '5 kg Pack',
      price: 225,
      mrp: 260,
      image: 'assets/products/gr-atta.jpg',
      fit: 'contain',
      badge: 'Bestseller',
      tags: ['bestseller', 'staple'],
      desc: '100% MP Sharbati whole wheat milled for soft, fluffy rotis that stay fresh longer.'
    },
    {
      id: 'gr-rice',
      category: 'grocery',
      name: 'India Gate Super Basmati Rice',
      unit: '1 kg Pouch',
      price: 115,
      mrp: 140,
      image: 'assets/products/gr-rice.jpg',
      fit: 'contain',
      badge: 'Popular',
      tags: ['bestseller'],
      desc: 'Aged long-grain aromatic basmati rice ideal for everyday pulao, biryani, and steamed rice.'
    },
    {
      id: 'gr-dal',
      category: 'grocery',
      name: 'Tata Sampann Unpolished Toor Dal',
      unit: '1 kg Pack',
      price: 168,
      mrp: 190,
      image: 'assets/products/gr-dal.jpg',
      fit: 'contain',
      badge: 'High Protein',
      tags: ['staple'],
      desc: 'Naturally rich in protein and fibre with zero artificial polishing for authentic ghar-ka-khana taste.'
    },
    {
      id: 'gr-oil',
      category: 'grocery',
      name: 'Fortune Soya Health Refined Oil',
      unit: '1 Litre Pouch',
      price: 138,
      mrp: 155,
      image: 'assets/products/gr-oil.jpg',
      fit: 'contain',
      badge: 'Daily Essential',
      tags: ['bestseller'],
      desc: 'Light, fortified refined soyabean oil suitable for everyday tadka, frying, and cooking.'
    },
    {
      id: 'gr-salt',
      category: 'grocery',
      name: 'Tata Salt Vacuum Evaporated Iodised',
      unit: '1 kg Pack',
      price: 28,
      mrp: 30,
      image: 'assets/products/gr-salt.jpg',
      fit: 'contain',
      badge: 'Under ₹50',
      tags: ['under50', 'bestseller'],
      desc: 'Trusted pure iodised salt for balanced everyday cooking.'
    },
    {
      id: 'gr-spices',
      category: 'grocery',
      name: 'Kitchen Masala Trio (Haldi, Mirch, Jeera)',
      unit: '3 × 100 g Combo',
      price: 99,
      mrp: 120,
      image: 'assets/products/gr-spices.jpg',
      fit: 'cover',
      badge: 'Combo Deal',
      tags: ['combo'],
      desc: 'Freshly ground turmeric, red chilli, and aromatic whole spices pack for daily Indian curries.'
    },
    {
      id: 'gr-noodles',
      category: 'grocery',
      name: 'Maggi 2-Minute Masala Noodles',
      unit: '4-Pack (280 g)',
      price: 56,
      mrp: 60,
      image: 'assets/products/gr-noodles.jpg',
      fit: 'contain',
      badge: 'Quick Snack',
      tags: ['bestseller'],
      desc: 'India’s favourite instant masala noodles — ready in minutes for evening cravings.'
    },

    // FRUITS
    {
      id: 'fr-apple',
      category: 'fruits',
      name: 'Fresh Shimla Royal Red Apples',
      unit: '1 kg (5–6 pcs)',
      price: 140,
      mrp: 170,
      image: 'assets/products/fr-apple.jpg',
      fit: 'contain',
      badge: 'Handpicked',
      tags: ['bestseller', 'fresh'],
      desc: 'Crisp, sweet, and juicy apples sorted fresh every morning.'
    },
    {
      id: 'fr-banana',
      category: 'fruits',
      name: 'Ripe Cavendish Yellow Bananas',
      unit: '1 Dozen (12 pcs)',
      price: 55,
      mrp: 65,
      image: 'assets/products/fr-banana.jpg',
      fit: 'contain',
      badge: 'Fresh Harvest',
      tags: ['fresh', 'bestseller'],
      desc: 'Naturally sweet energy-packed yellow bananas delivered fresh from local mandis.'
    },
    {
      id: 'fr-orange',
      category: 'fruits',
      name: 'Juicy Nagpur Santra / Oranges',
      unit: '1 kg Pack',
      price: 85,
      mrp: 100,
      image: 'assets/products/fr-orange.jpg',
      fit: 'contain',
      badge: 'Vitamin C',
      tags: ['fresh'],
      desc: 'Easy-peel sweet-tangy oranges bursting with fresh citrus juice.'
    },
    {
      id: 'fr-anar',
      category: 'fruits',
      name: 'Ruby Red Pomegranate (Anar)',
      unit: '500 g (2–3 pcs)',
      price: 95,
      mrp: 115,
      image: 'assets/products/fr-anar.jpg',
      fit: 'contain',
      badge: 'Sweet & Juicy',
      tags: ['fresh'],
      desc: 'Plump ruby-red pomegranates packed with antioxidants, perfect for snacking or fresh juice.'
    },

    // VEGETABLES
    {
      id: 'vg-tomato',
      category: 'vegetables',
      name: 'Fresh Desi Red Tomatoes',
      unit: '1 kg',
      price: 36,
      mrp: 45,
      image: 'assets/products/vg-tomato.jpg',
      fit: 'cover',
      badge: 'Under ₹50',
      tags: ['under50', 'fresh', 'bestseller'],
      desc: 'Farm-fresh, tangy red tomatoes perfect for dal tadka, sabzi, and chutneys.'
    },
    {
      id: 'vg-onion',
      category: 'vegetables',
      name: 'Nasik Red Onions (Pyaz)',
      unit: '1 kg',
      price: 42,
      mrp: 50,
      image: 'assets/products/vg-onion.jpg',
      fit: 'cover',
      badge: 'Under ₹50',
      tags: ['under50', 'bestseller'],
      desc: 'Firm, flavourful medium-sized red onions sorted for zero spoilage.'
    },
    {
      id: 'vg-potato',
      category: 'vegetables',
      name: 'Farm Fresh Aloo (Potatoes)',
      unit: '2 kg Family Pack',
      price: 58,
      mrp: 70,
      image: 'assets/products/vg-potato.jpg',
      fit: 'cover',
      badge: 'Value Pack',
      tags: ['bestseller'],
      desc: 'Clean, everyday potatoes ideal for parathas, fries, and curries.'
    },
    {
      id: 'vg-greens',
      category: 'vegetables',
      name: 'Fresh Green Broccoli Florets',
      unit: '400 g Pack',
      price: 65,
      mrp: 80,
      image: 'assets/products/vg-greens.jpg',
      fit: 'contain',
      badge: 'Farm Fresh',
      tags: ['fresh'],
      desc: 'Crisp, vibrant green broccoli heads harvested fresh for stir-fries and salads.'
    },
    {
      id: 'vg-herbs',
      category: 'vegetables',
      name: 'Fresh Green Coriander (Dhaniya) Bunch',
      unit: '200 g Bunch',
      price: 25,
      mrp: 35,
      image: 'assets/products/vg-herbs.jpg',
      fit: 'cover',
      badge: 'Under ₹50',
      tags: ['under50', 'fresh'],
      desc: 'Fragrant fresh green coriander leaves for everyday garnish and green chutney.'
    },

    // DAIRY
    {
      id: 'dy-milk',
      category: 'dairy',
      name: 'Amul Taaza Fresh Toned Milk',
      unit: '1 Litre Pouch',
      price: 54,
      mrp: 56,
      image: 'assets/products/dy-milk.jpg',
      fit: 'contain',
      badge: 'Morning Fresh',
      tags: ['bestseller'],
      desc: 'Chilled, hygienic toned milk ideal for morning chai, coffee, and smoothies.'
    },
    {
      id: 'dy-butter',
      category: 'dairy',
      name: 'Amul Pasteurised Salted Butter',
      unit: '100 g Pack',
      price: 58,
      mrp: 60,
      image: 'assets/products/dy-butter.jpg',
      fit: 'contain',
      badge: 'Bestseller',
      tags: ['bestseller'],
      desc: 'Classic creamy Amul butter for toast, parathas, and pav bhaji.'
    },
    {
      id: 'dy-paneer',
      category: 'dairy',
      name: 'Fresh Soft Malai Paneer',
      unit: '200 g Pack',
      price: 88,
      mrp: 100,
      image: 'assets/products/dy-paneer.jpg',
      fit: 'cover',
      badge: 'Fresh Chilled',
      tags: ['fresh'],
      desc: 'Velvety, protein-rich malai paneer cubes ready for matar paneer or tikka.'
    },
    {
      id: 'dy-dahi',
      category: 'dairy',
      name: 'Fresh Creamy Thick Dahi (Curd)',
      unit: '400 g Tub',
      price: 35,
      mrp: 40,
      image: 'assets/products/dy-dahi.jpg',
      fit: 'contain',
      badge: 'Under ₹50',
      tags: ['under50'],
      desc: 'Thick, smooth curd set hygienically for raita, lassi, or meals.'
    },

    // BAKERY
    {
      id: 'bk-bread',
      category: 'bakery',
      name: 'Harvest Gold White Sandwich Bread',
      unit: '400 g Loaf',
      price: 45,
      mrp: 50,
      image: 'assets/products/bk-bread.jpg',
      fit: 'contain',
      badge: 'Under ₹50',
      tags: ['under50', 'bestseller'],
      desc: 'Soft, fresh-baked sliced bread for morning toast and grilled sandwiches.'
    },
    {
      id: 'bk-rusk',
      category: 'bakery',
      name: 'Britannia Toastea Milk Rusk',
      unit: '300 g Pack',
      price: 50,
      mrp: 55,
      image: 'assets/products/bk-rusk.jpg',
      fit: 'contain',
      badge: 'Chai Partner',
      tags: ['under50'],
      desc: 'Crispy golden-baked elaichi milk rusks made for evening tea.'
    },
    {
      id: 'bk-muffin',
      category: 'bakery',
      name: 'Choco-Chip Soft Bakery Muffins',
      unit: 'Pack of 4 (180 g)',
      price: 95,
      mrp: 120,
      image: 'assets/products/bk-muffin.jpg',
      fit: 'cover',
      badge: 'Fresh Baked',
      tags: ['combo'],
      desc: 'Moist chocolate-chip bakery muffins loved by kids and sweet-tooth snackers.'
    },
    {
      id: 'bk-buns',
      category: 'bakery',
      name: 'Soft Bakery Pav & Burger Buns',
      unit: 'Pack of 6',
      price: 40,
      mrp: 45,
      image: 'assets/products/bk-buns.jpg',
      fit: 'cover',
      badge: 'Under ₹50',
      tags: ['under50'],
      desc: 'Fluffy bakery pav buns ideal for homemade vada pav, pav bhaji, or burgers.'
    },

    // STATIONERY
    {
      id: 'st-notebook',
      category: 'stationery',
      name: 'Classmate Spiral Long Notebook',
      unit: '180 Ruled Pages',
      price: 65,
      mrp: 75,
      image: 'assets/products/st-notebook.jpg',
      fit: 'cover',
      badge: 'Student Pick',
      tags: ['bestseller'],
      desc: 'Smooth, bright eco-friendly pages with durable spiral binding for school & college.'
    },
    {
      id: 'st-pens',
      category: 'stationery',
      name: 'Smooth Flow Blue Ball Pens',
      unit: 'Pack of 10 Pens',
      price: 85,
      mrp: 100,
      image: 'assets/products/st-pens.jpg',
      fit: 'contain',
      badge: 'Value Pack',
      tags: ['combo'],
      desc: 'Smudge-free, long-writing blue ballpoint pens for exams, notes, and office work.'
    },
    {
      id: 'st-pencil',
      category: 'stationery',
      name: 'HB Graphite Pencils Value Pack',
      unit: '10 Pencils Pack',
      price: 55,
      mrp: 65,
      image: 'assets/products/st-pencil.jpg',
      fit: 'contain',
      badge: 'School Pick',
      tags: ['combo'],
      desc: 'Extra-dark smooth writing HB pencils ideal for school homework and sketching.'
    },
    {
      id: 'st-paper',
      category: 'stationery',
      name: 'Ruled Study Registers (Pack of 3)',
      unit: '3 × 160 Pages',
      price: 120,
      mrp: 145,
      image: 'assets/products/st-paper.jpg',
      fit: 'contain',
      badge: 'Study Combo',
      tags: ['combo', 'staple'],
      desc: 'Bound ruled study notebooks suitable for school assignments, coaching notes, and accounts.'
    }
  ];

  const SEED_ORDERS = [
    {
      orderId: 'NN-4812',
      createdAt: '15 Dec 2026, 06:40 PM',
      customerName: 'Ankit Tiwari',
      phone: '9839011223',
      landmark: 'Campierganj Main Market',
      address: 'Opposite Chauraha Medical Store, Main Market',
      addressType: 'Shop',
      slot: 'Express (30–60 Mins)',
      payment: 'UPI on Delivery',
      tierLabel: '2 – 4 KM • ₹15',
      items: [
        { id: 'gr-atta', name: 'Aashirvaad Superior MP Chakki Atta', unit: '5 kg Pack', qty: 1, price: 225 },
        { id: 'dy-milk', name: 'Amul Taaza Fresh Toned Milk', unit: '1 Litre Pouch', qty: 2, price: 54 },
        { id: 'vg-tomato', name: 'Fresh Desi Red Tomatoes', unit: '1 kg', qty: 1, price: 36 }
      ],
      subtotal: 369,
      savings: 48,
      deliveryFee: 15,
      grandTotal: 384,
      status: 'Out for Delivery'
    },
    {
      orderId: 'NN-4819',
      createdAt: '15 Dec 2026, 07:15 PM',
      customerName: 'Priya Singh',
      phone: '9450123456',
      landmark: 'Campierganj Station Road',
      address: 'House No. 42, Near Railway Crossing, Station Road',
      addressType: 'Home',
      slot: 'Express (30–60 Mins)',
      payment: 'Cash on Delivery',
      tierLabel: '2 – 4 KM • ₹15',
      items: [
        { id: 'gr-rice', name: 'India Gate Super Basmati Rice', unit: '1 kg Pouch', qty: 2, price: 115 },
        { id: 'gr-dal', name: 'Tata Sampann Unpolished Toor Dal', unit: '1 kg Pack', qty: 1, price: 168 },
        { id: 'gr-oil', name: 'Fortune Soya Health Refined Oil', unit: '1 Litre Pouch', qty: 1, price: 138 },
        { id: 'dy-butter', name: 'Amul Pasteurised Salted Butter', unit: '100 g Pack', qty: 2, price: 58 }
      ],
      subtotal: 652,
      savings: 93,
      deliveryFee: 0,
      grandTotal: 652,
      status: 'Confirmed'
    }
  ];

  global.NapNowData = {
    STORE_CONFIG: STORE_CONFIG,
    DELIVERY_TIERS: DELIVERY_TIERS,
    LANDMARKS: LANDMARKS,
    CATEGORIES: CATEGORIES,
    PRODUCTS: PRODUCTS,
    SEED_ORDERS: SEED_ORDERS
  };
})(window);
