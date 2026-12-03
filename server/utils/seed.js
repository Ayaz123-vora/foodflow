require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');

const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Category = require('../models/Category');
const FoodItem = require('../models/FoodItem');
const Order = require('../models/Order');
const Review = require('../models/Review');
const Coupon = require('../models/Coupon');

const daysAgoDate = (daysAgo, hour = 13, minute = 30) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d;
};

const CUSTOMER_NAMES = [
  'Aarav Mehta',
  'Priya Nair',
  'Rohan Sharma',
  'Sneha Patel',
  'Vikram Desai',
  'Ananya Iyer',
  'Kabir Verma',
  'Diya Kulkarni',
  'Arjun Reddy',
  'Meera Joshi',
  'Siddharth Kapoor',
  'Neha Malhotra',
  'Karan Singh',
  'Pooja Gupta',
  'Aditya Rao',
  'Riya Chatterjee',
  'Nikhil Bansal',
  'Tanvi Bhatt',
  'Harsh Trivedi',
  'Ishita Roy',
  'Varun Menon',
  'Kavya Shetty',
  'Pranav Kulkarni',
  'Shruti Tiwari',
  'Manish Tiwari',
  'Divya Agarwal',
  'Sahil Khan',
  'Ritika Jain',
  'Devansh Shah',
  'Aarti Saxena',
  'Gaurav Mishra',
  'Simran Kaur',
];

const CITIES = [
  { city: 'Ahmedabad', state: 'Gujarat', postalCode: '380015' },
  { city: 'Mumbai', state: 'Maharashtra', postalCode: '400001' },
  { city: 'Bengaluru', state: 'Karnataka', postalCode: '560001' },
  { city: 'Pune', state: 'Maharashtra', postalCode: '411001' },
  { city: 'Delhi', state: 'Delhi', postalCode: '110001' },
];

const RESTAURANT_OWNER_NAMES = [
  'Rajeshwari Khanna',
  'Marco Bellini',
  'Chef Harpreet Gill',
  'Suresh Pillai',
  'Mei Lin Zhou',
  'Carlos Mendoza',
  'Farhan Qureshi',
  'Claire Dupont',
  'Vikrant Oberoi',
  'Nandini Hegde',
];

const CATEGORIES_DATA = [
  {
    name: 'Starters',
    description: 'Crispy appetizers, kebabs, and small plates to kick off your meal',
    image: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=400&q=80',
  },
  {
    name: 'Main Course',
    description: 'Rich curries, gravies, and hearty wholesome meals',
    image: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400&q=80',
  },
  {
    name: 'Pizza',
    description: 'Hand-tossed wood-fired pizzas with fresh mozzarella',
    image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&q=80',
  },
  {
    name: 'Burgers',
    description: 'Juicy gourmet burgers, sliders, and loaded fries',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&q=80',
  },
  {
    name: 'Biryani',
    description: 'Slow-cooked dum biryanis layered with fragrant basmati rice',
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400&q=80',
  },
  {
    name: 'Chinese',
    description: 'Wok-tossed noodles, fried rice, dimsums, and spicy Manchurian',
    image: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400&q=80',
  },
  {
    name: 'Desserts',
    description: 'Warm gulab jamuns, brownies, cheesecakes, and pastries',
    image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&q=80',
  },
  {
    name: 'Beverages',
    description: 'Fresh coolers, cold brews, masala chai, and milkshakes',
    image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&q=80',
  },
];

const RESTAURANTS_DATA = [
  {
    name: 'Spice Route Kitchen',
    description: 'Authentic North Indian curries, smoky tandoor kebabs, and fresh naans cooked to order.',
    phone: '9825011001',
    email: 'contact@spiceroute.in',
    address: '14 Sindhu Bhavan Road, Bodakdev',
    city: 'Ahmedabad',
    state: 'Gujarat',
    postalCode: '380054',
    cuisineTypes: ['Indian', 'Biryani'],
    image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=800&q=80',
    deliveryFee: 25,
    minimumOrder: 180,
    estimatedDeliveryTime: 30,
    isOpen: true,
    isActive: true,
    isFeatured: true,
  },
  {
    name: 'Bella Napoli Pizzeria',
    description: 'Neapolitan wood-fired pizzas, creamy pastas, and artisanal garlic breads.',
    phone: '9825011002',
    email: 'hello@bellanapoli.in',
    address: '22 Linking Road, Bandra West',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400050',
    cuisineTypes: ['Italian', 'Pizza'],
    image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&q=80',
    deliveryFee: 35,
    minimumOrder: 250,
    estimatedDeliveryTime: 35,
    isOpen: true,
    isActive: true,
    isFeatured: true,
  },
  {
    name: 'Nizam Royal Biryani',
    description: 'Traditional Hyderabadi and Lucknowi dum biryanis served with mirchi ka salan.',
    phone: '9825011003',
    email: 'orders@nizamroyal.in',
    address: '88 Indiranagar 100 Feet Road',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560038',
    cuisineTypes: ['Indian', 'Biryani'],
    image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?w=800&q=80',
    deliveryFee: 20,
    minimumOrder: 200,
    estimatedDeliveryTime: 28,
    isOpen: true,
    isActive: true,
    isFeatured: true,
  },
  {
    name: 'Dakshin Coastal Express',
    description: 'Crisp ghee roast dosas, fluffy idlis, Malabar parotta, and filter coffee.',
    phone: '9825011004',
    email: 'care@dakshincafe.in',
    address: '5 Church Street, Ashok Nagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '560001',
    cuisineTypes: ['South Indian', 'Indian'],
    image: 'https://images.unsplash.com/photo-1537047902294-62a40c20a6ae?w=800&q=80',
    deliveryFee: 15,
    minimumOrder: 120,
    estimatedDeliveryTime: 22,
    isOpen: true,
    isActive: true,
    isFeatured: true,
  },
  {
    name: 'Wok & Bamboo Bistro',
    description: 'Sizzling Schezwan bowls, hand-pulled Hakka noodles, and steamed momos.',
    phone: '9825011005',
    email: 'wok@wokandbamboo.in',
    address: '41 Koregaon Park Lane 7',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411001',
    cuisineTypes: ['Chinese', 'Fast Food'],
    image: 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?w=800&q=80',
    deliveryFee: 30,
    minimumOrder: 160,
    estimatedDeliveryTime: 32,
    isOpen: true,
    isActive: true,
    isFeatured: false,
  },
  {
    name: 'Burger Yard & Grill',
    description: 'Double smashed patties, crispy peri-peri fries, and thick Belgian shakes.',
    phone: '9825011006',
    email: 'grill@burgeryard.in',
    address: '19 Connaught Place Block B',
    city: 'Delhi',
    state: 'Delhi',
    postalCode: '110001',
    cuisineTypes: ['Fast Food', 'Burgers'],
    image: 'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?w=800&q=80',
    deliveryFee: 20,
    minimumOrder: 140,
    estimatedDeliveryTime: 25,
    isOpen: true,
    isActive: true,
    isFeatured: true,
  },
  {
    name: 'Taco Fiesta Cantina',
    description: 'Freshly pressed corn tacos, loaded burritos, and house-made guacamole.',
    phone: '9825011007',
    email: 'hola@tacofiesta.in',
    address: '72 CG Road, Navrangpura',
    city: 'Ahmedabad',
    state: 'Gujarat',
    postalCode: '380009',
    cuisineTypes: ['Mexican', 'Fast Food'],
    image: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&q=80',
    deliveryFee: 35,
    minimumOrder: 200,
    estimatedDeliveryTime: 38,
    isOpen: true,
    isActive: true,
    isFeatured: false,
  },
  {
    name: 'Sugar & Crumb Bakery',
    description: 'Artisanal sourdough, Belgian chocolate brownies, cheesecakes, and iced lattes.',
    phone: '9825011008',
    email: 'bake@sugarcrumb.in',
    address: '11 FC Road, Shivajinagar',
    city: 'Pune',
    state: 'Maharashtra',
    postalCode: '411004',
    cuisineTypes: ['Bakery', 'Desserts'],
    image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=800&q=80',
    deliveryFee: 25,
    minimumOrder: 150,
    estimatedDeliveryTime: 26,
    isOpen: true,
    isActive: true,
    isFeatured: true,
  },
  {
    name: 'Tandoor Tales',
    description: 'Charcoal-grilled tikkas, dal makhani simmered overnight, and kulchas.',
    phone: '9825011009',
    email: 'info@tandoortales.in',
    address: '303 Hauz Khas Village',
    city: 'Delhi',
    state: 'Delhi',
    postalCode: '110016',
    cuisineTypes: ['Indian'],
    image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=800&q=80',
    deliveryFee: 40,
    minimumOrder: 250,
    estimatedDeliveryTime: 40,
    isOpen: false,
    isActive: true,
    isFeatured: false,
  },
  {
    name: 'Milano Crust Lab',
    description: 'Thin-crust gourmet pizzas, calzones, and classic tiramisu.',
    phone: '9825011010',
    email: 'orders@milanocrust.in',
    address: '9 Juhu Tara Road',
    city: 'Mumbai',
    state: 'Maharashtra',
    postalCode: '400049',
    cuisineTypes: ['Italian', 'Pizza'],
    image: 'https://images.unsplash.com/photo-1590846406792-0adc7f938f1d?w=800&q=80',
    deliveryFee: 30,
    minimumOrder: 220,
    estimatedDeliveryTime: 34,
    isOpen: true,
    isActive: true,
    isFeatured: false,
  },
];

// Food catalog template mapped to restaurant index (0..9)
const FOODS_TEMPLATE = [
  // 0 - Spice Route Kitchen
  { r: 0, cat: 'Starters', name: 'Paneer Tikka Angara', desc: 'Smoky cottage cheese cubes marinated in hung curd and spices.', price: 240, veg: true, vegan: false, spice: 'Medium', prep: 18, img: 'https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?w=600&q=80' },
  { r: 0, cat: 'Starters', name: 'Murgh Malai Tikka', desc: 'Tender chicken morsels marinated in cream, cheese, and cardamom.', price: 290, veg: false, vegan: false, spice: 'Mild', prep: 20, img: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?w=600&q=80' },
  { r: 0, cat: 'Main Course', name: 'Butter Chicken', desc: 'Char-grilled chicken simmered in velvety tomato makhani gravy.', price: 340, veg: false, vegan: false, spice: 'Mild', prep: 22, img: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=600&q=80' },
  { r: 0, cat: 'Main Course', name: 'Paneer Butter Masala', desc: 'Soft paneer cubes cooked in rich cashew and tomato gravy.', price: 280, veg: true, vegan: false, spice: 'Mild', prep: 18, img: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&q=80' },
  { r: 0, cat: 'Main Course', name: 'Dal Makhani & Garlic Naan', desc: 'Slow-cooked black lentils served with 2 crisp garlic naans.', price: 250, veg: true, vegan: false, spice: 'Mild', prep: 20, img: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=600&q=80' },
  { r: 0, cat: 'Biryani', name: 'Awadhi Veg Biryani', desc: 'Aromatic basmati rice layered with vegetables, saffron, and mint.', price: 260, veg: true, vegan: true, spice: 'Medium', prep: 25, img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80' },
  { r: 0, cat: 'Desserts', name: 'Warm Gulab Jamun (2 pcs)', desc: 'Golden khoya dumplings soaked in rose-cardamom syrup.', price: 110, veg: true, vegan: false, spice: 'None', prep: 10, img: 'https://images.unsplash.com/photo-1666190092159-3171cf0fbb12?w=600&q=80' },
  { r: 0, cat: 'Beverages', name: 'Mango Lassi', desc: 'Chilled Alphonso mango yogurt smoothie topped with pistachios.', price: 120, veg: true, vegan: false, spice: 'None', prep: 8, img: 'https://images.unsplash.com/photo-1527661591475-527312dd65f5?w=600&q=80' },

  // 1 - Bella Napoli Pizzeria
  {
    r: 1,
    cat: 'Pizza',
    name: 'Classic Margherita Pizza',
    desc: 'San Marzano tomato sauce, fresh buffalo mozzarella, and sweet basil.',
    price: 320,
    veg: true,
    vegan: false,
    spice: 'None',
    prep: 20,
    img: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=600&q=80',
    customizations: [
      {
        groupName: 'Size',
        required: true,
        multiSelect: false,
        options: [
          { name: 'Regular (8")', extraPrice: 0 },
          { name: 'Medium (10")', extraPrice: 100 },
          { name: 'Large (12")', extraPrice: 200 },
        ],
      },
      {
        groupName: 'Extra Toppings',
        required: false,
        multiSelect: true,
        options: [
          { name: 'Extra Mozzarella', extraPrice: 50 },
          { name: 'Black Olives', extraPrice: 30 },
          { name: 'Jalapenos', extraPrice: 25 },
          { name: 'Roasted Mushrooms', extraPrice: 40 },
        ],
      },
    ],
  },
  {
    r: 1,
    cat: 'Pizza',
    name: 'Pepperoni & Hot Honey Pizza',
    desc: 'Crispy pepperoni cups, aged mozzarella, and chilli-infused honey.',
    price: 450,
    veg: false,
    vegan: false,
    spice: 'Medium',
    prep: 22,
    img: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&q=80',
    customizations: [
      {
        groupName: 'Size',
        required: true,
        multiSelect: false,
        options: [
          { name: 'Regular (8")', extraPrice: 0 },
          { name: 'Medium (10")', extraPrice: 120 },
          { name: 'Large (12")', extraPrice: 220 },
        ],
      },
    ],
  },
  { r: 1, cat: 'Pizza', name: 'Farmhouse Garden Pizza', desc: 'Bell peppers, sweet corn, mushrooms, and caramelized onions.', price: 360, veg: true, vegan: false, spice: 'Mild', prep: 20, img: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&q=80' },
  { r: 1, cat: 'Starters', name: 'Cheesy Garlic Breadsticks', desc: 'Oven-baked sourdough sticks brushed with herb garlic butter.', price: 180, veg: true, vegan: false, spice: 'None', prep: 12, img: 'https://images.unsplash.com/photo-1573140401552-3fab0b24306f?w=600&q=80' },
  { r: 1, cat: 'Main Course', name: 'Penne Arrabbiata', desc: 'Al dente penne tossed in spicy garlic tomato sauce and parmesan.', price: 310, veg: true, vegan: false, spice: 'Hot', prep: 18, img: 'https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?w=600&q=80' },
  { r: 1, cat: 'Desserts', name: 'Classic Tiramisu', desc: 'Espresso-soaked savoiardi layered with whipped mascarpone cream.', price: 220, veg: true, vegan: false, spice: 'None', prep: 10, img: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?w=600&q=80' },

  // 2 - Nizam Royal Biryani
  {
    r: 2,
    cat: 'Biryani',
    name: 'Hyderabadi Chicken Dum Biryani',
    desc: 'Long-grain basmati rice slow-cooked with spiced chicken, fried onions, and saffron.',
    price: 340,
    veg: false,
    vegan: false,
    spice: 'Hot',
    prep: 25,
    img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80',
    customizations: [
      {
        groupName: 'Portion',
        required: true,
        multiSelect: false,
        options: [
          { name: 'Single Serve', extraPrice: 0 },
          { name: 'Jumbo Pack (Serves 2)', extraPrice: 220 },
        ],
      },
      {
        groupName: 'Add-ons',
        required: false,
        multiSelect: true,
        options: [
          { name: 'Extra Boiled Egg', extraPrice: 25 },
          { name: 'Extra Burani Raita', extraPrice: 35 },
        ],
      },
    ],
  },
  { r: 2, cat: 'Biryani', name: 'Nizami Mutton Biryani', desc: 'Succulent marinated mutton cooked on dum with whole garam masala.', price: 420, veg: false, vegan: false, spice: 'Hot', prep: 28, img: 'https://images.unsplash.com/photo-1633945274405-b6c8069047b0?w=600&q=80' },
  { r: 2, cat: 'Biryani', name: 'Subz Zafrani Biryani', desc: 'Garden vegetables, paneer, and fragrant saffron rice served with raita.', price: 270, veg: true, vegan: false, spice: 'Medium', prep: 22, img: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=600&q=80' },
  { r: 2, cat: 'Starters', name: 'Chicken 65', desc: 'Crispy South-style spiced fried chicken tossed with curry leaves.', price: 260, veg: false, vegan: false, spice: 'Extra Hot', prep: 16, img: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?w=600&q=80' },
  { r: 2, cat: 'Desserts', name: 'Double Ka Meetha', desc: 'Traditional Hyderabadi bread pudding garnished with roasted nuts.', price: 140, veg: true, vegan: false, spice: 'None', prep: 10, img: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=600&q=80' },
  { r: 2, cat: 'Beverages', name: 'Mint Masala Chaas', desc: 'Refreshing spiced buttermilk tempered with roasted cumin.', price: 70, veg: true, vegan: false, spice: 'Mild', prep: 5, img: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&q=80' },

  // 3 - Dakshin Coastal Express
  { r: 3, cat: 'Main Course', name: 'Mysore Masala Dosa', desc: 'Golden crispy crepe smeared with spicy red chutney and potato masala.', price: 160, veg: true, vegan: true, spice: 'Medium', prep: 15, img: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600&q=80' },
  { r: 3, cat: 'Main Course', name: 'Ghee Podi Idli (3 pcs)', desc: 'Steamed rice cakes tossed in aromatic lentil podi and pure cow ghee.', price: 130, veg: true, vegan: false, spice: 'Medium', prep: 12, img: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?w=600&q=80' },
  { r: 3, cat: 'Starters', name: 'Medu Vada Platter (3 pcs)', desc: 'Crispy lentil doughnuts served with sambar and three chutneys.', price: 120, veg: true, vegan: true, spice: 'Mild', prep: 12, img: 'https://images.unsplash.com/photo-1630383249896-424e482df921?w=600&q=80' },
  { r: 3, cat: 'Main Course', name: 'Malabar Parotta & Veg Kurma', desc: 'Flaky layered flatbreads paired with coconut-cashew vegetable kurma.', price: 190, veg: true, vegan: true, spice: 'Mild', prep: 18, img: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&q=80' },
  { r: 3, cat: 'Beverages', name: 'Madras Filter Coffee', desc: 'Authentic decoction coffee frothed in traditional brass davara.', price: 80, veg: true, vegan: false, spice: 'None', prep: 6, img: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=600&q=80' },
  { r: 3, cat: 'Desserts', name: 'Rava Kesari Halwa', desc: 'Warm saffron-infused semolina dessert studded with cashews and raisins.', price: 110, veg: true, vegan: false, spice: 'None', prep: 10, img: 'https://images.unsplash.com/photo-1589119908995-c6837fa14848?w=600&q=80' },

  // 4 - Wok & Bamboo Bistro
  { r: 4, cat: 'Chinese', name: 'Veg Hakka Noodles', desc: 'Wok-tossed noodles with julienned peppers, cabbage, and soy-garlic.', price: 210, veg: true, vegan: true, spice: 'Medium', prep: 15, img: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=600&q=80' },
  { r: 4, cat: 'Chinese', name: 'Chilli Chicken Dry', desc: 'Crispy chicken tossed with bell peppers, green chillies, and dark soy.', price: 270, veg: false, vegan: false, spice: 'Hot', prep: 18, img: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=600&q=80' },
  { r: 4, cat: 'Starters', name: 'Steamed Veg Momos (8 pcs)', desc: 'Delicate dumplings stuffed with cabbage, ginger, and roasted sesame dip.', price: 160, veg: true, vegan: true, spice: 'Mild', prep: 15, img: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=600&q=80' },
  { r: 4, cat: 'Chinese', name: 'Schezwan Fried Rice', desc: 'Fiery wok-fried rice with burnt garlic, spring onions, and Schezwan oil.', price: 220, veg: true, vegan: true, spice: 'Hot', prep: 15, img: 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=600&q=80' },
  { r: 4, cat: 'Starters', name: 'Crispy Veg Spring Rolls', desc: 'Crunchy golden rolls filled with stir-fried glass noodles and veggies.', price: 170, veg: true, vegan: true, spice: 'Mild', prep: 14, img: 'https://images.unsplash.com/photo-1544025162-d76694265947?w=600&q=80' },
  { r: 4, cat: 'Beverages', name: 'Peach Iced Tea', desc: 'Chilled brewed black tea infused with juicy peach nectar.', price: 110, veg: true, vegan: true, spice: 'None', prep: 5, img: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=600&q=80' },

  // 5 - Burger Yard & Grill
  {
    r: 5,
    cat: 'Burgers',
    name: 'Classic Double Smash Burger',
    desc: 'Two seared beef-style/chicken patties, melted cheddar, pickles, and house sauce.',
    price: 260,
    veg: false,
    vegan: false,
    spice: 'Mild',
    prep: 15,
    img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80',
    customizations: [
      {
        groupName: 'Add-ons',
        required: false,
        multiSelect: true,
        options: [
          { name: 'Extra Cheddar Slice', extraPrice: 35 },
          { name: 'Crispy Onion Rings', extraPrice: 45 },
          { name: 'Jalapeno Relish', extraPrice: 20 },
        ],
      },
      {
        groupName: 'Combo Upgrade',
        required: false,
        multiSelect: false,
        options: [
          { name: 'Burger Only', extraPrice: 0 },
          { name: 'Add Peri-Peri Fries & Cola', extraPrice: 110 },
        ],
      },
    ],
  },
  { r: 5, cat: 'Burgers', name: 'Crispy Paneer Peri-Peri Burger', desc: 'Crunchy herb-crusted paneer patty with spicy peri-peri mayo and slaw.', price: 220, veg: true, vegan: false, spice: 'Medium', prep: 15, img: 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=600&q=80' },
  { r: 5, cat: 'Burgers', name: 'Smoky BBQ Chicken Burger', desc: 'Char-grilled chicken breast glazed with smoky hickory BBQ sauce.', price: 250, veg: false, vegan: false, spice: 'Mild', prep: 16, img: 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?w=600&q=80' },
  { r: 5, cat: 'Starters', name: 'Loaded Cheese Fries', desc: 'Crisp skin-on fries drizzled with warm nacho cheese and chives.', price: 160, veg: true, vegan: false, spice: 'Mild', prep: 10, img: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=600&q=80' },
  { r: 5, cat: 'Beverages', name: 'Belgian Chocolate Milkshake', desc: 'Thick hand-spun dark chocolate ice cream shake.', price: 150, veg: true, vegan: false, spice: 'None', prep: 8, img: 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=600&q=80' },
  { r: 5, cat: 'Desserts', name: 'Hot Fudge Brownie Sundae', desc: 'Gooey walnut brownie topped with vanilla bean scoop and hot fudge.', price: 180, veg: true, vegan: false, spice: 'None', prep: 10, img: 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=600&q=80' },

  // 6 - Taco Fiesta Cantina
  { r: 6, cat: 'Starters', name: 'Loaded Guacamole Nachos', desc: 'Crisp tortilla chips topped with melted queso, salsa fresca, and guacamole.', price: 230, veg: true, vegan: false, spice: 'Medium', prep: 12, img: 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=600&q=80' },
  { r: 6, cat: 'Main Course', name: 'Chipotle Bean & Rice Burrito', desc: 'Warm flour tortilla stuffed with black beans, cilantro rice, and salsa.', price: 260, veg: true, vegan: true, spice: 'Medium', prep: 15, img: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=600&q=80' },
  { r: 6, cat: 'Main Course', name: 'Grilled Chicken Fajita Tacos (3 pcs)', desc: 'Soft corn tortillas with smoky chicken strips, charred peppers, and sour cream.', price: 290, veg: false, vegan: false, spice: 'Medium', prep: 16, img: 'https://images.unsplash.com/photo-1565299585323-38d6b0865b47?w=600&q=80' },
  { r: 6, cat: 'Desserts', name: 'Cinnamon Sugar Churros', desc: 'Crisp fried pastry sticks dusted with cinnamon sugar and dark chocolate dip.', price: 170, veg: true, vegan: false, spice: 'None', prep: 12, img: 'https://images.unsplash.com/photo-1624371414361-e670edf4898d?w=600&q=80' },
  { r: 6, cat: 'Beverages', name: 'Virgin Mint Mojito', desc: 'Zesty lime cooler muddled with fresh garden mint and sparkling soda.', price: 120, veg: true, vegan: true, spice: 'None', prep: 6, img: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&q=80' },

  // 7 - Sugar & Crumb Bakery
  { r: 7, cat: 'Desserts', name: 'Dark Chocolate Truffle Pastry', desc: 'Rich moist sponge layered with silky 70% dark chocolate ganache.', price: 160, veg: true, vegan: false, spice: 'None', prep: 8, img: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=600&q=80' },
  { r: 7, cat: 'Desserts', name: 'Biscoff Baked Cheesecake', desc: 'Creamy New York cheesecake swirled with caramelized Biscoff spread.', price: 240, veg: true, vegan: false, spice: 'None', prep: 8, img: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?w=600&q=80' },
  { r: 7, cat: 'Desserts', name: 'Walnut Fudge Brownie Box (2 pcs)', desc: 'Dense, crackly-top chocolate brownies studded with toasted walnuts.', price: 190, veg: true, vegan: false, spice: 'None', prep: 10, img: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=600&q=80' },
  { r: 7, cat: 'Starters', name: 'Butter Croissant & Jam', desc: 'Flaky French-butter laminated croissant baked fresh every morning.', price: 140, veg: true, vegan: false, spice: 'None', prep: 8, img: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600&q=80' },
  { r: 7, cat: 'Beverages', name: 'Iced Caramel Cold Brew', desc: '18-hour cold-steeped espresso over ice with salted caramel cream.', price: 170, veg: true, vegan: false, spice: 'None', prep: 6, img: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600&q=80' },

  // 8 - Tandoor Tales
  { r: 8, cat: 'Starters', name: 'Tandoori Chicken (Half)', desc: 'Classic clay-oven roasted chicken marinated in Kashmiri chilli and yogurt.', price: 320, veg: false, vegan: false, spice: 'Medium', prep: 24, img: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?w=600&q=80' },
  { r: 8, cat: 'Starters', name: 'Hara Bhara Kebab (6 pcs)', desc: 'Pan-seared spinach, green pea, and potato patties stuffed with paneer.', price: 210, veg: true, vegan: false, spice: 'Mild', prep: 16, img: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=600&q=80' },
  { r: 8, cat: 'Main Course', name: 'Kadai Paneer Combo', desc: 'Cottage cheese tossed with crushed coriander and bell peppers + 2 rotis.', price: 290, veg: true, vegan: false, spice: 'Medium', prep: 20, img: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=600&q=80' },
  { r: 8, cat: 'Main Course', name: 'Amritsari Chole & Kulcha', desc: 'Spiced chickpeas paired with crisp tandoori potato-stuffed kulcha.', price: 230, veg: true, vegan: false, spice: 'Medium', prep: 18, img: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80' },
  { r: 8, cat: 'Beverages', name: 'Kesar Badam Thandai', desc: 'Chilled saffron almond milk infused with rose petals and fennel.', price: 140, veg: true, vegan: false, spice: 'None', prep: 6, img: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&q=80' },

  // 9 - Milano Crust Lab
  {
    r: 9,
    cat: 'Pizza',
    name: 'Quattro Formaggi Pizza',
    desc: 'Four-cheese artisan crust with mozzarella, gorgonzola, parmesan, and cheddar.',
    price: 410,
    veg: true,
    vegan: false,
    spice: 'None',
    prep: 22,
    img: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80',
    customizations: [
      {
        groupName: 'Size',
        required: true,
        multiSelect: false,
        options: [
          { name: 'Medium (10")', extraPrice: 0 },
          { name: 'Large (12")', extraPrice: 160 },
        ],
      },
    ],
  },
  { r: 9, cat: 'Pizza', name: 'Pesto & Burrata Thin Crust', desc: 'Basil pesto base topped with creamy burrata and sun-dried tomatoes.', price: 440, veg: true, vegan: false, spice: 'None', prep: 22, img: 'https://images.unsplash.com/photo-1595854341625-f33ee10dbf94?w=600&q=80' },
  { r: 9, cat: 'Main Course', name: 'Mushroom Truffle Risotto', desc: 'Slow-simmered Arborio rice with wild mushrooms and truffle oil.', price: 390, veg: true, vegan: false, spice: 'None', prep: 24, img: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?w=600&q=80' },
  { r: 9, cat: 'Starters', name: 'Bruschetta Pomodoro', desc: 'Grilled country bread topped with marinated heirloom tomatoes and basil.', price: 190, veg: true, vegan: true, spice: 'None', prep: 12, img: 'https://images.unsplash.com/photo-1572695157366-5e585ab2b69f?w=600&q=80' },
  { r: 9, cat: 'Desserts', name: 'Salted Caramel Panna Cotta', desc: 'Silky vanilla cream pudding finished with sea-salt caramel.', price: 200, veg: true, vegan: false, spice: 'None', prep: 10, img: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?w=600&q=80' },
  { r: 9, cat: 'Beverages', name: 'Sparkling Berry Lemonade', desc: 'Crushed blackberries, fresh lemon juice, and sparkling mineral water.', price: 130, veg: true, vegan: true, spice: 'None', prep: 5, img: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600&q=80' },
];

// Add a few extra unavailable/seasonal items to ensure total > 50 and test unavailability handling
const EXTRA_FOODS = [
  { r: 0, cat: 'Main Course', name: 'Rogan Josh Lamb Curry', desc: 'Kashmiri spiced lamb simmered slowly with fennel and ginger.', price: 410, veg: false, vegan: false, spice: 'Hot', prep: 25, available: false, img: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80' },
  { r: 2, cat: 'Biryani', name: 'Kolkata Egg Biryani', desc: 'Fragrant rice with spiced potatoes, boiled eggs, and kewra essence.', price: 250, veg: false, vegan: false, spice: 'Medium', prep: 22, available: true, img: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80' },
  { r: 3, cat: 'Main Course', name: 'Onion Rava Roast Dosa', desc: 'Lacy semolina crepe studded with caramelized onions and peppercorns.', price: 170, veg: true, vegan: true, spice: 'Mild', prep: 15, available: true, img: 'https://images.unsplash.com/photo-1668236543090-82eba5ee5976?w=600&q=80' },
  { r: 4, cat: 'Chinese', name: 'Veg Manchurian Gravy', desc: 'Crispy vegetable dumplings simmered in garlic-soy-coriander sauce.', price: 210, veg: true, vegan: true, spice: 'Medium', prep: 18, available: true, img: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=600&q=80' },
  { r: 5, cat: 'Burgers', name: 'Nashville Hot Chicken Burger', desc: 'Extra-crispy spiced chicken fillet with dill pickles and slaw.', price: 280, veg: false, vegan: false, spice: 'Extra Hot', prep: 18, available: false, img: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&q=80' },
];

const REVIEW_COMMENTS = [
  'Food arrived piping hot and packaging was super neat. Will definitely order again!',
  'Authentic flavors and generous portions. Worth every rupee.',
  'Super quick delivery and great taste. The spice balance was spot on.',
  'Loved the freshness! One of my favorite spots on FoodFlow.',
  'Good quality and nicely packed, though delivery took an extra 5 minutes.',
  'Amazing aroma and rich taste. Highly recommend trying their signature dish!',
  'Consistently great food every time I order.',
  'Tasty and fresh, hit the spot for weekend dinner!',
];

async function seedDatabase() {
  await connectDB();
  console.log('Clearing existing FoodFlow collections...');

  await Promise.all([
    User.deleteMany({}),
    Restaurant.deleteMany({}),
    Category.deleteMany({}),
    FoodItem.deleteMany({}),
    Order.deleteMany({}),
    Review.deleteMany({}),
    Coupon.deleteMany({}),
  ]);

  const salt = await bcrypt.genSalt(10);
  const adminPassword = await bcrypt.hash('Admin@123', salt);
  const ownerPassword = await bcrypt.hash('Restaurant@123', salt);
  const customerPassword = await bcrypt.hash('Customer@123', salt);

  // 1. Admin User
  await User.collection.insertOne({
    name: 'FoodFlow Admin',
    email: 'admin@foodflow.in',
    password: adminPassword,
    phone: '9999900000',
    role: 'admin',
    address: {
      street: 'FoodFlow HQ, SG Highway',
      city: 'Ahmedabad',
      state: 'Gujarat',
      postalCode: '380054',
    },
    favorites: [],
    isActive: true,
    createdAt: daysAgoDate(10, 9, 0),
    updatedAt: daysAgoDate(10, 9, 0),
  });

  // 2. 10 Restaurant Owners
  const ownerDocs = RESTAURANT_OWNER_NAMES.map((name, idx) => {
    const cityInfo = CITIES[idx % CITIES.length];
    return {
      name,
      email: `owner${idx + 1}@foodflow.in`,
      password: ownerPassword,
      phone: `98250120${String(idx + 1).padStart(2, '0')}`,
      role: 'restaurant',
      address: {
        street: `${10 + idx} Culinary Avenue`,
        ...cityInfo,
      },
      favorites: [],
      isActive: true,
      createdAt: daysAgoDate(7 - (idx % 3), 10, 0),
      updatedAt: daysAgoDate(7 - (idx % 3), 10, 0),
    };
  });
  const insertedOwners = await User.collection.insertMany(ownerDocs);
  const ownerIds = Object.values(insertedOwners.insertedIds);

  // 3. 32 Customers spread across the week
  const customerDocs = CUSTOMER_NAMES.map((name, idx) => {
    const cityInfo = CITIES[idx % CITIES.length];
    return {
      name,
      email: `customer${idx + 1}@foodflow.in`,
      password: customerPassword,
      phone: `9898011${String(idx + 1).padStart(3, '0')}`,
      role: 'customer',
      address: {
        street: `Flat ${101 + idx}, Green Park Residency`,
        ...cityInfo,
      },
      favorites: [],
      isActive: idx !== 31, // keep 1 deactivated user for admin demo
      createdAt: daysAgoDate(idx % 7, 11 + (idx % 8), 15),
      updatedAt: daysAgoDate(idx % 7, 11 + (idx % 8), 15),
    };
  });
  const insertedCustomers = await User.collection.insertMany(customerDocs);
  const customerIds = Object.values(insertedCustomers.insertedIds);

  // 4. Categories
  const categories = await Category.insertMany(CATEGORIES_DATA);
  const categoryMap = new Map(categories.map((c) => [c.name, c._id]));

  // 5. Restaurants
  const restaurantsToInsert = RESTAURANTS_DATA.map((r, idx) => ({
    ...r,
    owner: ownerIds[idx],
  }));
  const restaurants = await Restaurant.insertMany(restaurantsToInsert);

  // Give customer1 a couple of favorite restaurants
  await User.findByIdAndUpdate(customerIds[0], {
    favorites: [restaurants[0]._id, restaurants[1]._id, restaurants[2]._id],
  });

  // 6. Food Items (50+)
  const allTemplates = [...FOODS_TEMPLATE, ...EXTRA_FOODS];
  const foodDocs = allTemplates.map((item, idx) => ({
    restaurant: restaurants[item.r]._id,
    category: categoryMap.get(item.cat),
    name: item.name,
    description: item.desc,
    price: item.price,
    image: item.img,
    isVegetarian: item.veg,
    isVegan: item.vegan,
    spiceLevel: item.spice,
    preparationTime: item.prep,
    isAvailable: item.available !== undefined ? item.available : true,
    rating: Number((4.1 + (idx % 9) * 0.1).toFixed(1)),
    orderCount: 15 + ((idx * 7) % 60),
    customizations: item.customizations || [],
  }));
  const foodItems = await FoodItem.insertMany(foodDocs);

  // Group food items by restaurant for order generation
  const foodsByRestaurant = new Map();
  foodItems.forEach((f) => {
    const key = f.restaurant.toString();
    if (!foodsByRestaurant.has(key)) foodsByRestaurant.set(key, []);
    if (f.isAvailable) foodsByRestaurant.get(key).push(f);
  });

  // 7. Coupons
  const nextMonth = new Date();
  nextMonth.setDate(nextMonth.getDate() + 45);
  await Coupon.insertMany([
    {
      code: 'WELCOME20',
      description: '20% off up to Rs. 120 on orders above Rs. 250',
      discountType: 'percentage',
      discountValue: 20,
      minOrderAmount: 250,
      maxDiscount: 120,
      expiresAt: nextMonth,
      isActive: true,
    },
    {
      code: 'FOODFLOW50',
      description: 'Flat Rs. 50 off on orders above Rs. 200',
      discountType: 'flat',
      discountValue: 50,
      minOrderAmount: 200,
      expiresAt: nextMonth,
      isActive: true,
    },
    {
      code: 'FEAST100',
      description: 'Flat Rs. 100 off on orders above Rs. 550',
      discountType: 'flat',
      discountValue: 100,
      minOrderAmount: 550,
      expiresAt: nextMonth,
      isActive: true,
    },
    {
      code: 'BIRYANI15',
      description: '15% off at Nizam Royal Biryani on orders above Rs. 300',
      discountType: 'percentage',
      discountValue: 15,
      minOrderAmount: 300,
      maxDiscount: 100,
      restaurant: restaurants[2]._id,
      expiresAt: nextMonth,
      isActive: true,
    },
  ]);

  // 8. 66 Orders across the last 7 days (including today!)
  const ordersToInsert = [];
  const paymentMethods = ['Cash on Delivery', 'Demo Card', 'Test Payment'];

  for (let i = 0; i < 66; i++) {
    // Spread heavily across last 7 days, with ~12 orders today (daysAgo = 0)
    const daysAgo = i < 12 ? 0 : (i % 6) + 1;
    const hour = 10 + (i % 11);
    const minute = (i * 13) % 60;
    const createdAt = daysAgoDate(daysAgo, hour, minute);

    const customerIdx = i < 10 ? 0 : i % (customerIds.length - 1);
    const customerId = customerIds[customerIdx];
    const customerName = CUSTOMER_NAMES[customerIdx];
    const cityInfo = CITIES[customerIdx % CITIES.length];

    // Weight towards featured restaurants and open ones
    const restIdx = i % 9; // avoid closed Tandoor Tales for active today orders, or include older ones
    const restaurant = restaurants[restIdx];
    const restFoods = foodsByRestaurant.get(restaurant._id.toString()) || [];
    if (restFoods.length === 0) continue;

    // Pick 1 to 3 items
    const itemCount = (i % 3) + 1;
    const chosenItems = [];
    let subtotal = 0;
    for (let j = 0; j < itemCount; j++) {
      const food = restFoods[(i + j) % restFoods.length];
      const qty = ((i + j) % 2) + 1;
      subtotal += food.price * qty;
      chosenItems.push({
        foodItem: food._id,
        name: food.name,
        basePrice: food.price,
        price: food.price,
        quantity: qty,
        selectedCustomizations: [],
        specialInstructions: j === 0 && i % 5 === 0 ? 'Less spicy please' : '',
      });
    }

    const discount = subtotal >= 450 && i % 3 === 0 ? 50 : 0;
    const deliveryFee = restaurant.deliveryFee;
    const totalAmount = Math.max(0, subtotal + deliveryFee - discount);
    const paymentMethod = paymentMethods[i % paymentMethods.length];

    let orderStatus = 'Delivered';
    if (daysAgo === 0) {
      const todayStatuses = [
        'Placed',
        'Placed',
        'Confirmed',
        'Preparing',
        'Preparing',
        'Ready',
        'Out for Delivery',
        'Delivered',
        'Delivered',
        'Cancelled',
        'Placed',
        'Confirmed',
      ];
      orderStatus = todayStatuses[i % todayStatuses.length];
    } else if (i % 11 === 0) {
      orderStatus = 'Cancelled';
    }

    let paymentStatus = 'Paid';
    if (orderStatus === 'Cancelled') {
      paymentStatus = paymentMethod === 'Cash on Delivery' ? 'Pending' : 'Refunded';
    } else if (paymentMethod === 'Cash on Delivery' && orderStatus !== 'Delivered') {
      paymentStatus = 'Pending';
    }

    const y = createdAt.getFullYear();
    const m = String(createdAt.getMonth() + 1).padStart(2, '0');
    const d = String(createdAt.getDate()).padStart(2, '0');
    const orderNumber = `FF-${y}${m}${d}-${1001 + i}`;

    const statusHistory = [
      { status: 'Placed', updatedAt: createdAt, note: 'Order placed by customer' },
    ];
    if (orderStatus !== 'Placed' && orderStatus !== 'Cancelled') {
      statusHistory.push({
        status: orderStatus,
        updatedAt: new Date(createdAt.getTime() + 15 * 60000),
        note: `Order marked as ${orderStatus}`,
      });
    } else if (orderStatus === 'Cancelled') {
      statusHistory.push({
        status: 'Cancelled',
        updatedAt: new Date(createdAt.getTime() + 5 * 60000),
        note: 'Cancelled by customer',
      });
    }

    ordersToInsert.push({
      orderNumber,
      customer: customerId,
      restaurant: restaurant._id,
      items: chosenItems,
      deliveryAddress: {
        fullName: customerName,
        phone: `9898011${String(customerIdx + 1).padStart(3, '0')}`,
        address: `Flat ${101 + customerIdx}, Green Park Residency`,
        city: cityInfo.city,
        state: cityInfo.state,
        postalCode: cityInfo.postalCode,
      },
      subtotal,
      deliveryFee,
      discount,
      couponCode: discount > 0 ? 'FOODFLOW50' : '',
      totalAmount,
      paymentMethod,
      paymentStatus,
      orderStatus,
      statusHistory,
      customerNote: i % 4 === 0 ? 'Please ring the bell once' : '',
      createdAt,
      updatedAt: createdAt,
    });
  }

  const insertedOrders = await Order.insertMany(ordersToInsert);

  // 9. Reviews for Delivered orders
  const deliveredOrders = insertedOrders.filter(
    (o) => o.orderStatus === 'Delivered'
  );
  const reviewsToInsert = [];
  for (let i = 0; i < Math.min(30, deliveredOrders.length); i++) {
    const ord = deliveredOrders[i];
    const rating = i % 5 === 0 ? 4 : i % 7 === 0 ? 3 : 5;
    reviewsToInsert.push({
      customer: ord.customer,
      restaurant: ord.restaurant,
      order: ord._id,
      rating,
      comment: REVIEW_COMMENTS[i % REVIEW_COMMENTS.length],
      createdAt: new Date(ord.createdAt.getTime() + 90 * 60000),
      updatedAt: new Date(ord.createdAt.getTime() + 90 * 60000),
    });
  }
  await Review.insertMany(reviewsToInsert);

  // 10. Recompute each restaurant's rating & reviewCount from real reviews
  for (const rest of restaurants) {
    const restReviews = reviewsToInsert.filter(
      (r) => r.restaurant.toString() === rest._id.toString()
    );
    if (restReviews.length > 0) {
      const avg =
        restReviews.reduce((sum, r) => sum + r.rating, 0) / restReviews.length;
      await Restaurant.findByIdAndUpdate(rest._id, {
        rating: Number(avg.toFixed(1)),
        reviewCount: restReviews.length,
      });
    } else {
      await Restaurant.findByIdAndUpdate(rest._id, {
        rating: 4.3,
        reviewCount: 0,
      });
    }
  }

  console.log('Seed completed successfully:');
  console.log(`- Categories: ${categories.length}`);
  console.log(`- Restaurants: ${restaurants.length}`);
  console.log(`- Food Items: ${foodItems.length}`);
  console.log(`- Customers: ${customerDocs.length}`);
  console.log(`- Restaurant Owners: ${ownerDocs.length}`);
  console.log(`- Orders: ${insertedOrders.length}`);
  console.log(`- Reviews: ${reviewsToInsert.length}`);
  console.log('Demo Accounts:');
  console.log('  Admin:      admin@foodflow.in / Admin@123');
  console.log('  Restaurant: owner1@foodflow.in / Restaurant@123');
  console.log('  Customer:   customer1@foodflow.in / Customer@123');

  await mongoose.connection.close();
  process.exit(0);
}

seedDatabase().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
