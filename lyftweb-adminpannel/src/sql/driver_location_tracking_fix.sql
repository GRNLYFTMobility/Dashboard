-- Simple migration to fix driver_locations table and related objects

-- First, drop dependent objects to avoid issues
DROP VIEW IF EXISTS latest_driver_locations CASCADE;
DROP FUNCTION IF EXISTS cleanup_old_driver_locations() CASCADE;
DROP FUNCTION IF EXISTS get_drivers_in_zone(UUID) CASCADE;

-- Check column existence and set up based on what's actually there
DO $$
DECLARE
    has_timestamp boolean := false;
    has_recorded_at boolean := false;
    column_name text;
BEGIN
    -- Check if the table exists at all
    IF NOT EXISTS (
        SELECT FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename = 'driver_locations'
    ) THEN
        -- Create fresh table with recorded_at column
        RAISE NOTICE 'Creating driver_locations table from scratch';
        
        CREATE TABLE driver_locations (
            id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
            driver_id UUID NOT NULL,
            latitude FLOAT NOT NULL,
            longitude FLOAT NOT NULL,
            timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), -- Use timestamp initially for compatibility
            accuracy FLOAT,
            heading FLOAT,
            speed FLOAT,
            metadata JSONB,
            created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
        );
        
        -- Create indexes
        CREATE INDEX idx_driver_locations_driver_id ON driver_locations(driver_id);
        CREATE INDEX idx_driver_locations_timestamp ON driver_locations(timestamp);
        
        -- Set flag for next steps
        has_timestamp := true;
    ELSE
        -- Check which column exists
        SELECT column_name INTO column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'driver_locations'
        AND column_name IN ('timestamp', 'recorded_at')
        LIMIT 1;
        
        IF column_name = 'timestamp' THEN
            has_timestamp := true;
            RAISE NOTICE 'Found column "timestamp" in driver_locations table';
        ELSIF column_name = 'recorded_at' THEN
            has_recorded_at := true;
            RAISE NOTICE 'Found column "recorded_at" in driver_locations table';
        ELSE
            RAISE EXCEPTION 'Could not find either timestamp or recorded_at column in driver_locations table';
        END IF;
    END IF;
    
    -- Now create the appropriate objects based on which column exists
    IF has_timestamp THEN
        -- Create view using timestamp column
        EXECUTE '
        CREATE OR REPLACE VIEW latest_driver_locations AS
        SELECT DISTINCT ON (driver_id)
            driver_id,
            latitude,
            longitude,
            timestamp,
            accuracy,
            heading,
            speed,
            metadata
        FROM driver_locations
        ORDER BY driver_id, timestamp DESC';
        
        -- Create cleanup function using timestamp
        EXECUTE '
        CREATE OR REPLACE FUNCTION cleanup_old_driver_locations() 
        RETURNS void AS $$
        BEGIN
            DELETE FROM driver_locations 
            WHERE timestamp < (now() - INTERVAL ''7 days'');
        END;
        $$ LANGUAGE plpgsql';
        
        -- Create zone function using timestamp
        EXECUTE '
        CREATE OR REPLACE FUNCTION get_drivers_in_zone(zone_id UUID) 
        RETURNS TABLE (
            driver_id UUID,
            latitude FLOAT,
            longitude FLOAT,
            time_recorded TIMESTAMP WITH TIME ZONE,
            distance_to_center FLOAT
        ) AS $$
        DECLARE
            zone_record RECORD;
        BEGIN
            SELECT * INTO zone_record FROM zone_overrides WHERE id = zone_id;
            
            IF NOT FOUND THEN
                RAISE EXCEPTION ''Zone not found: %'', zone_id;
            END IF;
            
            RETURN QUERY
            SELECT 
                dl.driver_id,
                dl.latitude,
                dl.longitude,
                dl.timestamp,
                0::FLOAT AS distance_to_center
            FROM latest_driver_locations dl
            LIMIT 10;
        END;
        $$ LANGUAGE plpgsql';
        
    ELSIF has_recorded_at THEN
        -- Create view using recorded_at column
        EXECUTE '
        CREATE OR REPLACE VIEW latest_driver_locations AS
        SELECT DISTINCT ON (driver_id)
            driver_id,
            latitude,
            longitude,
            recorded_at,
            accuracy,
            heading,
            speed,
            metadata
        FROM driver_locations
        ORDER BY driver_id, recorded_at DESC';
        
        -- Create cleanup function using recorded_at
        EXECUTE '
        CREATE OR REPLACE FUNCTION cleanup_old_driver_locations() 
        RETURNS void AS $$
        BEGIN
            DELETE FROM driver_locations 
            WHERE recorded_at < (now() - INTERVAL ''7 days'');
        END;
        $$ LANGUAGE plpgsql';
        
        -- Create zone function using recorded_at
        EXECUTE '
        CREATE OR REPLACE FUNCTION get_drivers_in_zone(zone_id UUID) 
        RETURNS TABLE (
            driver_id UUID,
            latitude FLOAT,
            longitude FLOAT,
            time_recorded TIMESTAMP WITH TIME ZONE,
            distance_to_center FLOAT
        ) AS $$
        DECLARE
            zone_record RECORD;
        BEGIN
            SELECT * INTO zone_record FROM zone_overrides WHERE id = zone_id;
            
            IF NOT FOUND THEN
                RAISE EXCEPTION ''Zone not found: %'', zone_id;
            END IF;
            
            RETURN QUERY
            SELECT 
                dl.driver_id,
                dl.latitude,
                dl.longitude,
                dl.recorded_at,
                0::FLOAT AS distance_to_center
            FROM latest_driver_locations dl
            LIMIT 10;
        END;
        $$ LANGUAGE plpgsql';
    END IF;
END $$;

-- Rename timestamp to recorded_at if needed
DO $$
BEGIN
    -- Check if timestamp column exists
    IF EXISTS (
        SELECT FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'driver_locations'
        AND column_name = 'timestamp'
    ) AND NOT EXISTS (
        SELECT FROM information_schema.columns
        WHERE table_schema = 'public'
        AND table_name = 'driver_locations'
        AND column_name = 'recorded_at'
    ) THEN
        -- Rename column and index if exists
        ALTER TABLE driver_locations RENAME COLUMN "timestamp" TO recorded_at;
        
        IF EXISTS (
            SELECT FROM pg_indexes
            WHERE schemaname = 'public' 
            AND indexname = 'idx_driver_locations_timestamp'
        ) THEN
            ALTER INDEX idx_driver_locations_timestamp RENAME TO idx_driver_locations_recorded_at;
        END IF;
        
        RAISE NOTICE 'Renamed timestamp column to recorded_at';
    END IF;
END $$; 