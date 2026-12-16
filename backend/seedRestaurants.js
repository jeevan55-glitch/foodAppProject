
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Restaurant = require("./models/restaurant");

dotenv.config({ path: "./config/config.env" });

const restaurants = [
  {
    name: "Bawarchi",
    address: "RTC X Roads, Chikkadpally, Hyderabad, Telangana",
    isVeg: false,
    location: { type: "Point", coordinates: [78.4947, 17.4062] },
  },
  {
    name: "Shah Ghouse",
    address: "Tolichowki, Hyderabad, Telangana",
    isVeg: false,
    location: { type: "Point", coordinates: [78.4011, 17.3974] },
  },
  {
    name: "Paradise",
    address: "Paradise Circle, Secunderabad, Hyderabad, Telangana",
    isVeg: false,
    location: { type: "Point", coordinates: [78.4983, 17.4435] },
  },
  {
    name: "Cafe Bahar",
    address: "Basheerbagh, Hyderabad, Telangana",
    isVeg: false,
    location: { type: "Point", coordinates: [78.4772, 17.4008] },
  },
  {
    name: "Hotel Shadab",
    address: "High Court Road, near Charminar, Hyderabad, Telangana",
    isVeg: false,
    location: { type: "Point", coordinates: [78.4747, 17.3616] },
  },
  {
    name: "Pista House",
    address: "Nayapul, Hyderabad, Telangana",
    isVeg: false,
    location: { type: "Point", coordinates: [78.4740, 17.3690] },
  },
  {
    name: "Chutneys",
    address: "Jubilee Hills, Hyderabad, Telangana",
    isVeg: true,
    location: { type: "Point", coordinates: [78.4090, 17.4310] },
  },
  {
    name: "The Spicy Venue",
    address: "Jubilee Hills, Hyderabad, Telangana",
    isVeg: false,
    location: { type: "Point", coordinates: [78.4110, 17.4300] },
  },
  {
    name: "Jewel of Nizam",
    address: "The Golkonda Resort, Gandipet, Hyderabad, Telangana",
    isVeg: false,
    location: { type: "Point", coordinates: [78.3810, 17.3920] },
  },
  {
    name: "Taj Mahal Hotel",
    address: "Abids, Hyderabad, Telangana",
    isVeg: true,
    location: { type: "Point", coordinates: [78.4770, 17.3890] },
  },
];

async function seedRestaurants() {
  try {
    await mongoose.connect(process.env.DB_URI);

    let added = 0;
    let skipped = 0;

    for (const restaurant of restaurants) {
      const existing = await Restaurant.findOne({
        name: restaurant.name,
      });

      if (existing) {
  await Restaurant.updateOne(
    { _id: existing._id },
    { $set: { location: restaurant.location } }
  );

  console.log(`Updated: ${restaurant.name}`);
  skipped++;
  continue;
}

      await Restaurant.create(restaurant);
      console.log(`Added: ${restaurant.name}`);
      added++;
    }

    console.log(`Finished! Added: ${added}, Skipped: ${skipped}`);
  } catch (error) {
    console.error("Seeding failed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
}

seedRestaurants();
