INSERT INTO app_settings (key, value) VALUES ('mercadopago_public_key', 'APP_USR-bc872f2e-3da5-46b4-9e52-b38e456ac350')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;