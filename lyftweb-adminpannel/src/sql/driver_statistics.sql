-- Function to get driver statistics
CREATE OR REPLACE FUNCTION get_driver_statistics(driver_id UUID)
RETURNS JSON AS $$
DECLARE
  total_rides INTEGER;
  completed_rides INTEGER;
  cancelled_rides INTEGER;
  avg_rating FLOAT;
  total_earnings FLOAT;
  current_month_rides INTEGER;
  current_month_earnings FLOAT;
  average_ride_duration INTERVAL;
  most_common_service_type TEXT;
  result JSON;
BEGIN
  -- Get total rides
  SELECT COUNT(*) INTO total_rides
  FROM rides
  WHERE driver_id = $1;
  
  -- Get completed rides
  SELECT COUNT(*) INTO completed_rides
  FROM rides
  WHERE driver_id = $1 AND status = 'completed';
  
  -- Get cancelled rides
  SELECT COUNT(*) INTO cancelled_rides
  FROM rides
  WHERE driver_id = $1 AND status = 'cancelled';
  
  -- Get average rating
  SELECT AVG(driver_rating) INTO avg_rating
  FROM rides
  WHERE driver_id = $1 AND driver_rating IS NOT NULL;
  
  -- Get total earnings
  SELECT COALESCE(SUM(driver_earnings), 0) INTO total_earnings
  FROM rides
  WHERE driver_id = $1 AND status = 'completed';
  
  -- Get current month statistics
  SELECT 
    COUNT(*),
    COALESCE(SUM(driver_earnings), 0)
  INTO 
    current_month_rides,
    current_month_earnings
  FROM rides
  WHERE 
    driver_id = $1 
    AND status = 'completed'
    AND DATE_TRUNC('month', completed_at) = DATE_TRUNC('month', CURRENT_DATE);
  
  -- Get average ride duration for completed rides
  SELECT AVG(completed_at - started_at) INTO average_ride_duration
  FROM rides
  WHERE 
    driver_id = $1 
    AND status = 'completed'
    AND started_at IS NOT NULL
    AND completed_at IS NOT NULL;
  
  -- Get most common service type
  SELECT service_type INTO most_common_service_type
  FROM rides
  WHERE driver_id = $1
  GROUP BY service_type
  ORDER BY COUNT(*) DESC
  LIMIT 1;
  
  -- Construct the result JSON
  result := json_build_object(
    'total_rides', total_rides,
    'completed_rides', completed_rides,
    'cancelled_rides', cancelled_rides,
    'completion_rate', CASE WHEN total_rides > 0 THEN (completed_rides::FLOAT / total_rides) * 100 ELSE 0 END,
    'avg_rating', avg_rating,
    'total_earnings', total_earnings,
    'current_month_rides', current_month_rides,
    'current_month_earnings', current_month_earnings,
    'average_ride_duration_mins', EXTRACT(EPOCH FROM average_ride_duration) / 60,
    'most_common_service_type', most_common_service_type
  );
  
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Function to handle the driver onboarding process
CREATE OR REPLACE FUNCTION begin_driver_onboarding(
  driver_data JSONB,
  vehicle_data JSONB,
  document_data JSONB[]
)
RETURNS JSONB AS $$
DECLARE
  created_driver_id UUID;
  created_vehicle_id UUID;
  document_id UUID;
  doc JSONB;
BEGIN
  -- Start a transaction
  BEGIN
    -- Create driver
    INSERT INTO drivers (
      full_name,
      email,
      phone,
      license_number,
      license_expiry,
      address,
      date_of_birth,
      created_by,
      is_verified,
      verification_status,
      status,
      created_at,
      updated_at
    )
    VALUES (
      driver_data->>'full_name',
      driver_data->>'email',
      driver_data->>'phone',
      driver_data->>'license_number',
      (driver_data->>'license_expiry')::DATE,
      driver_data->>'address',
      (driver_data->>'date_of_birth')::DATE,
      (driver_data->>'created_by')::UUID,
      (driver_data->>'is_verified')::BOOLEAN,
      driver_data->>'verification_status',
      driver_data->>'status',
      NOW(),
      NOW()
    )
    RETURNING id INTO created_driver_id;
    
    -- Create vehicle if provided
    IF vehicle_data IS NOT NULL AND vehicle_data != 'null' THEN
      INSERT INTO vehicles (
        make,
        model,
        year,
        color,
        license_plate,
        registration_number,
        type,
        insurance_policy_number,
        insurance_expiry,
        is_active,
        created_at,
        created_by
      )
      VALUES (
        vehicle_data->>'make',
        vehicle_data->>'model',
        (vehicle_data->>'year')::INTEGER,
        vehicle_data->>'color',
        vehicle_data->>'license_plate',
        vehicle_data->>'registration_number',
        vehicle_data->>'type',
        vehicle_data->>'insurance_policy_number',
        (vehicle_data->>'insurance_expiry')::DATE,
        TRUE,
        NOW(),
        (driver_data->>'created_by')::UUID
      )
      RETURNING id INTO created_vehicle_id;
      
      -- Update driver with vehicle ID
      UPDATE drivers
      SET vehicle_id = created_vehicle_id
      WHERE id = created_driver_id;
    END IF;
    
    -- Process documents if provided
    IF document_data IS NOT NULL AND jsonb_array_length(document_data) > 0 THEN
      FOR doc IN SELECT * FROM jsonb_array_elements(document_data)
      LOOP
        INSERT INTO driver_documents (
          driver_id,
          type,
          document_url,
          expiry_date,
          verification_status,
          is_verified,
          uploaded_at,
          uploaded_by
        )
        VALUES (
          created_driver_id,
          doc->>'type',
          doc->>'document_url',
          (doc->>'expiry_date')::DATE,
          'pending',
          FALSE,
          NOW(),
          (driver_data->>'created_by')::UUID
        );
      END LOOP;
    END IF;
    
    -- Return success with driver ID
    RETURN jsonb_build_object(
      'success', TRUE,
      'driver_id', created_driver_id,
      'vehicle_id', created_vehicle_id
    );
  EXCEPTION
    WHEN OTHERS THEN
      -- Roll back the transaction on error
      RAISE;
  END;
END;
$$ LANGUAGE plpgsql; 