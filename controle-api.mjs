// Script de contrôle fourni par les consignes : vérifie la clé et le modèle.
import "dotenv/config"
import OpenAI from "openai"

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
  timeout: 30000,
  maxRetries: 0
})
const resultat = await client.responses.create({
  model: process.env.OPENAI_MODEL,
  input: "Réponds uniquement par le mot Bonjour."
})
console.log(resultat.output_text)
