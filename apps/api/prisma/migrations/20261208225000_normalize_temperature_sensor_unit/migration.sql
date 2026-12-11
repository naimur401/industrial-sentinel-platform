UPDATE "sensors"
SET "unit" = '°C'
WHERE "sensor_type" = 'TEMPERATURE'
  AND "unit" = chr(65533) || 'C';
