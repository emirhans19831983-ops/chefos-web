// n8n Webhook URL adresinizi buraya yapıştırın.
// Boş bırakılırsa formlar doğrudan yeşil onay ekranı gösterir.
export const N8N_WEBHOOK_URL = '';

export interface ChefosLeadPayload {
  isletmeAdi: string;
  yetkiliAdi: string;
  telefon: string;
  sehir?: string;
  isletmeTuru: string;
  secilenPaket: string;
  kaynak: string;
  tarih: string;
}

export async function submitChefosLead(payload: ChefosLeadPayload): Promise<void> {
  if (N8N_WEBHOOK_URL.trim() === '') {
    return;
  }

  try {
    await fetch(N8N_WEBHOOK_URL.trim(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('n8n Webhook bağlantı hatası:', err);
  }
}
