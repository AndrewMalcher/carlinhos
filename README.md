# Carlinhos • oficina de elétrica automotiva

## Primeira execução no Windows

Use Node.js 24 LTS com npm, VS Code e Docker Desktop em execução com contêineres Linux. Extraia o ZIP e abra a pasta carlinhos que contém package.json. Em Terminal > Novo Terminal, execute cada linha e aguarde concluir.

```powershell
npm.cmd ci
node setup.mjs
docker compose up -d --wait
npm.cmd run setup
npm.cmd run dev
```

Abra [Início](http://127.0.0.1:3000), [Agendamento](http://127.0.0.1:3000/agendar) ou [Painel](http://127.0.0.1:3000/admin). Se a porta estiver ocupada, use a exibida no terminal.

A senha está em ADMIN_PASSWORD no arquivo .env criado na pasta do projeto. Copie apenas o conteúdo entre aspas. Pode substituí-lo por uma senha longa e exclusiva com pelo menos 12 caracteres. Reinicie o servidor após alterar o arquivo. Não publique o .env. Preserve PG_PASSWORD e DATABASE_URL para continuar acessando o volume local.

## Uso diário

Com Docker aberto, rode docker compose up -d --wait e npm.cmd run dev. Para encerrar, pressione Ctrl+C e rode docker compose stop. O volume preserva os dados. Não use down -v se quiser mantê-los.

Com PostgreSQL já instalado, pode dispensar o Docker. Crie um banco vazio exclusivo, rode node setup.mjs e ajuste DATABASE_URL no .env para a conexão desse banco antes de npm.cmd run setup. Não execute db push em um banco com dados de outros sistemas.

## Teste manual

1. No painel escolha uma data futura, clique em Consultar e salve uma exceção como 08:00-12:00,13:00-17:00. Para fechar o dia, deixe o campo vazio e salve.
2. Faça uma reserva com dados fictícios em outra janela. Recarregue a agenda. Um serviço de 60 minutos às 09h bloqueia 09h15 e libera 10h, caso não haja outro conflito.
3. Em Cancelar reserva, confirme a exclusão. Reconsulte o dia. Remova a exceção para restaurar o padrão semanal.
4. Ajuste preços, duração e serviços no painel. Alterações preservam os dados das reservas existentes. Horários especiais são manuais. A agenda usa UTC−4 de Manaus e intervalos de 15 minutos.

## Desenvolvimento

- src/app contém páginas e ações no servidor. src/lib reúne Prisma, sessão e cálculo de horários. public/logo.png contém o símbolo da opção 02.
- npm.cmd test executa os testes de horários. npm.cmd run build compila a aplicação.
- npm.cmd run setup gera o cliente Prisma, sincroniza o esquema e cadastra os 13 serviços de exemplo. Não importa reservas do HTML antigo.
- O painel usa uma senha única e sessão assinada de oito horas. As gravações da agenda passam pela mesma transação com bloqueio da linha de configuração. Não grave reservas diretamente por SQL.
- Versão local. Antes de expor à internet, configure HTTPS e COOKIE_SECURE=true, limite tentativas de login e reservas, defina backups, retenção de dados e migrações. Revise valores e horários com a oficina. O atalho do WhatsApp abre uma conversa sem envio automático. Não há pagamento online nem lembretes automáticos.
