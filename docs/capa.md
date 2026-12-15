# Capa interativa do Carlinhos

A imagem [cupe-amarelo.png](../public/cupe-amarelo.png) foi gerada com a ferramenta integrada ImageGen. O Next.js entrega a imagem em tamanhos adaptados à tela.

Os três pontos da foto levam ao agendamento. O componente [Showcase](../src/components/Showcase.tsx) procura no catálogo ativo o primeiro serviço com “bateria”, “lâmpada” ou “faróis auxiliares” no nome. Se não houver correspondência, o ponto some. O preço e a duração vêm do cadastro da oficina.

Ao trocar a foto, ajuste a proporção de `.vehicle`, as posições de `.hood`, `.lamp` e `.bumper` e o brilho do farol em [showcase.css](../src/app/showcase.css). Confira a posição dos pontos no celular e no computador.

## Prompt usado no ImageGen

Fotografia publicitária automotiva panorâmica 2.4:1, cinematográfica e fotorrealista. Um único cupê esportivo moderno amarelo ouro intenso, sem marca, visto bem de perto em três quartos dianteiros baixos, apontando para a esquerda. Carro só na metade direita, cortado pela borda direita. Destaque para um lindo farol de LED branco aceso muito nítido em 70% da largura e 50% da altura da cena, grade preta, reflexos realistas no capô, parte da roda dianteira de liga preta. Garagem escura sofisticada com discretas linhas diagonais de luz industrial refletidas na pintura e no chão de concreto. Grande espaço negativo preto na metade esquerda para texto que será adicionado no site. Alto contraste, preto carvão e amarelo, sem letreiros, sem pessoas, sem emblemas, sem letras, sem marca d’água.
