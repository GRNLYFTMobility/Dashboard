-- Function to get passenger statistics
CREATE OR REPLACE FUNCTION get_passenger_statistics(passenger_id UUID)
RETURNS JSON AS $$
DECLARE
  total_rides INTEGER;
  completed_rides INTEGER;
  cancelled_rides INTEGER;
  avg_rating FLOAT;
  total_spent FLOAT;
  favourite_pickup_address TEXT;
  favourite_dropoff_address TEXT;
  result JSON;
BEGIN
  -- Get total rides
  SELECT COUNT(*) INTO total_rides
  FROM rides
  WHERE rider_id = passenger_id;
  
  -- Get completed rides
  SELECT COUNT(*) INTO completed_rides
  FROM rides
  WHERE rider_id = passenger_id AND status = 'completed';
  
  -- Get cancelled rides
  SELECT COUNT(*) INTO cancelled_rides
  FROM rides
  WHERE rider_id = passenger_id AND status = 'cancelled';
  
  -- Get average rating
  SELECT AVG(rider_rating) INTO avg_rating
  FROM rides
  WHERE rider_id = passenger_id AND rider_rating IS NOT NULL;
  
  -- Get total spent
  SELECT COALESCE(SUM(fare_amount), 0) INTO total_spent
  FROM rides
  WHERE rider_id = passenger_id AND status = 'completed';
  
  -- Get most frequent pickup location
  SELECT l.address INTO favourite_pickup_address
  FROM rides r
  JOIN locations l ON r.pickup_location_id = l.id
  WHERE r.rider_id = passenger_id
  GROUP BY l.address
  ORDER BY COUNT(*) DESC
  LIMIT 1;
  
  -- Get most frequent dropoff location
  SELECT l.address INTO favourite_dropoff_address
  FROM rides r
  JOIN locations l ON r.dropoff_location_id = l.id
  WHERE r.rider_id = passenger_id
  GROUP BY l.address
  ORDER BY COUNT(*) DESC
  LIMIT 1;
  
  -- Construct the result JSON
  result := json_build_object(
    'total_rides', total_rides,
    'completed_rides', completed_rides,
    'cancelled_rides', cancelled_rides,
    'completion_rate', CASE WHEN total_rides > 0 THEN (completed_rides::FLOAT / total_rides) * 100 ELSE 0 END,
    'avg_rating', avg_rating,
    'total_spent', total_spent,
    'favourite_pickup', favourite_pickup_address,
    'favourite_dropoff', favourite_dropoff_address
  );
  
  RETURN result;
END;
$$ LANGUAGE plpgsql; 