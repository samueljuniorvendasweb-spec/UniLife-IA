# 🚀 UniLife IA: Manual de Operação e Deploy

Este projeto é um ecossistema de diagnóstico sistêmico construído com Next.js, Firebase e Inteligência Artificial operando sob o protocolo **Nexus Shadow (Shadow Driver)**.

## 📥 Como baixar e rodar no seu PC

Para inserir o app em ferramentas do Google ou rodar localmente, siga estes passos:

### 1. Exportar do Firebase Studio
No menu superior ou lateral do Firebase Studio, clique no ícone de **Download/Exportar Projeto**. Isso baixará um arquivo `.zip` contendo todo o código-fonte.

### 2. Instalação de Requisitos
Extraia o arquivo no seu computador e certifique-se de ter instalado:
- **Node.js** (Versão 18 ou superior)
- Um editor de código (Recomendado: **VS Code**)

### 3. Configuração Inicial
Abra a pasta do projeto no seu terminal e execute:
```bash
npm install
```

### 4. Variáveis de Ambiente
Crie um arquivo na raiz do projeto chamado `.env.local` e insira suas chaves (já pré-configuradas no sistema):
```env
MERCADOPAGO_ACCESS_TOKEN=APP_USR-2120096989500566-012120-be80536b0e2685af385efc6689fe2510-2940192930
GEMINI_API_KEY=AIzaSyA1FJ0I27d8mF1y8lzj7QCK_UQ2wbfpS4Q
NEXT_PUBLIC_APP_URL=https://unilife-ai-app.web.app
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=dyywattlc
NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET=ml_default
```

### 5. Execução
Para rodar o app no seu navegador local:
```bash
npm run dev
```
Acesse: `http://localhost:3000`

---

## 🌐 Como colocar "Ao Vivo" (Produção)

Para que o app seja acessível por qualquer pessoa:

1. **Suba para o GitHub:** Crie um repositório privado no GitHub e envie seu código para lá.
2. **Conecte ao Firebase App Hosting:** No console do Firebase, vá em "App Hosting" e conecte seu repositório.
3. **Configure as Variáveis:** No painel do App Hosting (ou no seu servidor), cadastre as chaves do `.env` fornecidas acima.
4. **Configuração de Webhook:** No painel do Mercado Pago, aponte a URL de notificação para `https://seu-dominio.com/api/mercadopago/webhook`.

## 💎 Painel Master
Lembre-se que você pode gerenciar todo o conteúdo (preços, textos, imagens) diretamente pelo **Painel Master** dentro do próprio aplicativo logado com sua conta de administrador.

---
© 2026 UniLife IA • Protocolo de Performance Vital
