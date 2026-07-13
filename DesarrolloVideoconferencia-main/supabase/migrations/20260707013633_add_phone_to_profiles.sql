/*
# Add phone column to profiles

## Summary
Adds a phone column to the profiles table for storing user phone numbers.

## Modified Tables
- `profiles`: Added `phone` (text, nullable) column
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone text;
