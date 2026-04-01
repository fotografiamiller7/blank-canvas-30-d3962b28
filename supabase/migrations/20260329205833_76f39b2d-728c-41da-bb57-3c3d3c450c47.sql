-- Converter todos os tokens vitalícios (pro) para packs de 400 créditos, mantendo o uso atual
UPDATE public.keys
SET 
  type = 'pack',
  credit_limit = 400
WHERE type = 'pro';

-- Remover a opção de compra do token vitalício das configurações
DELETE FROM public.app_settings 
WHERE key = 'pro_token_price';

-- Nota: O prefixo da chave (ex: PRO-XXXX-...) será mantido para não quebrar a configuração atual dos usuários na extensão, 
-- mas o sistema agora tratará como um pacote limitado a 400 créditos.