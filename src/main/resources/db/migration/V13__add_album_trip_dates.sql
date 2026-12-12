ALTER TABLE album ADD COLUMN trip_start_date DATE;
ALTER TABLE album ADD COLUMN trip_end_date DATE;

ALTER TABLE album ADD CONSTRAINT chk_album_trip_dates
    CHECK (trip_end_date IS NULL OR(trip_start_date IS NOT NULL AND trip_end_date >= trip_start_date));