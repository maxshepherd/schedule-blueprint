-- Schedule Blueprint Database Schema

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Activities table (reusable activity templates)
CREATE TABLE activities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#3b82f6',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Activity slots table (scheduled instances)
CREATE TABLE activity_slots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  activity_id UUID NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  day_of_week TEXT NOT NULL CHECK (day_of_week IN ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')),
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT valid_time_range CHECK (end_time > start_time)
);

-- Indexes for performance
CREATE INDEX idx_activities_user_id ON activities(user_id);
CREATE INDEX idx_activity_slots_user_id ON activity_slots(user_id);
CREATE INDEX idx_activity_slots_day ON activity_slots(day_of_week);
CREATE INDEX idx_activity_slots_activity_id ON activity_slots(activity_id);

-- Unique constraint to prevent overlapping slots
CREATE UNIQUE INDEX idx_no_overlap ON activity_slots(user_id, day_of_week, start_time, end_time);

-- Row Level Security (RLS) Policies

-- Enable RLS
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_slots ENABLE ROW LEVEL SECURITY;

-- Activities policies
CREATE POLICY "Users can view their own activities"
  ON activities FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own activities"
  ON activities FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own activities"
  ON activities FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own activities"
  ON activities FOR DELETE
  USING (auth.uid() = user_id);

-- Activity slots policies
CREATE POLICY "Users can view their own activity slots"
  ON activity_slots FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own activity slots"
  ON activity_slots FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own activity slots"
  ON activity_slots FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own activity slots"
  ON activity_slots FOR DELETE
  USING (auth.uid() = user_id);

-- Function to check for overlapping slots
CREATE OR REPLACE FUNCTION check_slot_overlap()
RETURNS TRIGGER AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM activity_slots
    WHERE user_id = NEW.user_id
      AND day_of_week = NEW.day_of_week
      AND id != COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
      AND (
        (start_time, end_time) OVERLAPS (NEW.start_time, NEW.end_time)
      )
  ) THEN
    RAISE EXCEPTION 'Activity slot overlaps with existing slot';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to prevent overlapping slots
CREATE TRIGGER prevent_slot_overlap
  BEFORE INSERT OR UPDATE ON activity_slots
  FOR EACH ROW
  EXECUTE FUNCTION check_slot_overlap();
