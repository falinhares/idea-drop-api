import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config(); //para ler arquivo .env

const app = express();
const PORT = process.env.PORT || 8000; //usar variável de ambiente por segurança

app.use(cors()); //middleware para evitar problemas do UI ser em um servidor e API em outro

app.listen(PORT, () => {
  console.log(`Server is running on ${PORT}`);
});
