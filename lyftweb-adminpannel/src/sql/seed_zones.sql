-- Seed data for zones table
-- Execute this file to populate the zones table with sample data

-- Clear existing data (optional)
-- TRUNCATE zones CASCADE;

-- Main city zones for Delhi
INSERT INTO zones (name, description, is_active)
VALUES 
  ('Delhi - North', 'North Delhi service zone including Civil Lines, Rohini, and Model Town', true),
  ('Delhi - South', 'South Delhi service zone including Hauz Khas, Saket, and Greater Kailash', true),
  ('Delhi - East', 'East Delhi service zone including Laxmi Nagar, Preet Vihar, and Shahdara', true),
  ('Delhi - West', 'West Delhi service zone including Rajouri Garden, Janakpuri, and Dwarka', true),
  ('Delhi - Central', 'Central Delhi service zone including Connaught Place, Karol Bagh, and New Delhi Railway Station', true);

-- Main city zones for Mumbai
INSERT INTO zones (name, description, is_active)
VALUES 
  ('Mumbai - South', 'South Mumbai service zone including Colaba, Fort, and Nariman Point', true),
  ('Mumbai - Western', 'Western Mumbai service zone including Bandra, Andheri, and Borivali', true),
  ('Mumbai - Central', 'Central Mumbai service zone including Dadar, Matunga, and Sion', true),
  ('Mumbai - Harbour', 'Harbour Line Mumbai service zone including Vashi, Nerul, and Belapur', true),
  ('Mumbai - Thane', 'Thane service zone', true);

-- Main city zones for Bangalore
INSERT INTO zones (name, description, is_active)
VALUES 
  ('Bangalore - Central', 'Central Bangalore service zone including MG Road, Brigade Road, and Cubbon Park', true),
  ('Bangalore - East', 'East Bangalore service zone including Indiranagar, Whitefield, and CV Raman Nagar', true),
  ('Bangalore - West', 'West Bangalore service zone including Rajajinagar, Malleshwaram, and Yeshwanthpur', true),
  ('Bangalore - South', 'South Bangalore service zone including Jayanagar, JP Nagar, and BTM Layout', true),
  ('Bangalore - North', 'North Bangalore service zone including Hebbal, Yelahanka, and Devanahalli', true);

-- Main city zones for Kolkata
INSERT INTO zones (name, description, is_active)
VALUES 
  ('Kolkata - North', 'North Kolkata service zone including Shyambazar, Dumdum, and Baranagar', true),
  ('Kolkata - South', 'South Kolkata service zone including Ballygunge, Gariahat, and Jadavpur', true),
  ('Kolkata - Central', 'Central Kolkata service zone including Park Street, Esplanade, and New Market', true),
  ('Kolkata - East', 'East Kolkata service zone including Salt Lake, Rajarhat, and New Town', true),
  ('Kolkata - Howrah', 'Howrah service zone', true);

-- Main city zones for Chennai
INSERT INTO zones (name, description, is_active)
VALUES 
  ('Chennai - North', 'North Chennai service zone including Tondiarpet, Royapuram, and Perambur', true),
  ('Chennai - Central', 'Central Chennai service zone including Egmore, Nungambakkam, and T Nagar', true),
  ('Chennai - South', 'South Chennai service zone including Adyar, Velachery, and Thiruvanmiyur', true),
  ('Chennai - West', 'West Chennai service zone including Vadapalani, Porur, and Valasaravakkam', true),
  ('Chennai - OMR', 'Old Mahabalipuram Road IT Corridor', true);

-- Test inactive zones
INSERT INTO zones (name, description, is_active)
VALUES 
  ('Hyderabad - Test', 'Test zone for Hyderabad - not yet active', false),
  ('Pune - Test', 'Test zone for Pune - not yet active', false),
  ('Jaipur - Test', 'Test zone for Jaipur - not yet active', false);

-- NOTE: In a real-world application, you would also need to populate the zone_boundaries table
-- with GeoJSON polygon data representing the actual boundaries of each zone. 