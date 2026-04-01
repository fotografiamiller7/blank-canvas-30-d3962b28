
-- Ban the 3 referred fraudulent accounts
UPDATE public.profiles SET banned = true, banned_reason = 'Conta fraudulenta vinculada ao afiliado PZPMMA1L' WHERE id IN ('3ef74ae6-8ab8-4497-94b1-05798792846d', '1bfbe2db-6fd5-4a69-a43f-e0fa2e1a1514', '491da647-f135-409e-9b5e-4768a272a306');

-- Delete the 3 fraudulent PACK tokens (100 credits each) from nilson samuel
DELETE FROM public.keys WHERE id IN ('60f86bd3-ee79-4ffb-b351-5537d09bd96c', '50184036-8627-4883-8f8d-8fc40f802cce', '4075e508-37e1-4271-8368-c9eb788aaee8');
