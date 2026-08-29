---
name: Lista de Pedidos
description: Lista de Pedidos para Padaria
colors:
  primary: "#1A1C1E"
  onPrimary: "#FFFFFF"
  surface: "#FFFFFF"
  onSurface: "#1A1C1E"
  muted: "#6B7280"
  danger: "#B3261E"
colorsDark:
  primary: "#FFFFFF"
  onPrimary: "#1A1C1E"
  surface: "#1A1C1E"
  onSurface: "#FFFFFF"
  muted: "#9CA3AF"
  danger: "#E15851"
typography:
  display:
    fontFamily: Inter
    fontSize: 2.25rem
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: -0.02em
  body:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 500
rounded:
  sm: 4px
  md: 8px
  lg: 16px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm} {spacing.md}"
  buttonSecondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.onSurface}"
    rounded: "{rounded.md}"
    padding: "{spacing.sm} {spacing.md}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.onSurface}"
    rounded: "{rounded.lg}"
    padding: "{spacing.lg}"
  caption:
    textColor: "{colors.muted}"
  alert:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.danger}"
    rounded: "{rounded.md}"
    padding: "{spacing.md}"
---

## Overview

<<Uma frase sobre a sensacao que a tela tem que passar. Ex.: "Sobrio e direto.
Parece um relatorio bem feito, nao um app de startup.">>

Quem usa: <<seu cliente>>. Usa <<no celular / no computador>>, <<com pressa /
sentado>>. O sucesso e <<a acao que ele precisa completar>>.

## Colors

- **primary** - a cor da acao. Botao principal, link, estado ativo. So uma acao
  primaria por tela.
- **surface / onSurface** - fundo e texto. E onde 90% da tela vive.
- **muted** - texto secundario, legenda, rotulo. Nunca para texto que precisa
  ser lido.
- **danger** - so destruicao e erro. Nunca decoracao.

Sem gradiente. Sem segunda cor de destaque.

## Typography

Uma familia so. Tres tamanhos: display, body, label.
Hierarquia se faz com **tamanho e peso**, nao com cor nova nem com fonte nova.

## Layout

Grade de 8px - todo espacamento e multiplo de 8. Largura maxima de texto:
**72 caracteres**. Respiro externo minimo: {spacing.lg}.
Espaco em branco e a decoracao.

## Elevation & Depth

Padrao: **sem sombra**. Separacao por borda de 1px em #E5E7EB (claro) /
#2C2F32 (escuro - colorsDark).
Sombra so em coisa que flutua de verdade (modal, menu suspenso).

(A cor da borda vai escrita aqui, e nao como token, porque o formato ainda
nao tem sub-token de cor de borda em components. Os validos sao:
backgroundColor, textColor, typography, rounded, padding, size, height, width.)

## Shapes

rounded.md (8px) em botao e campo. rounded.lg (16px) em card.
Nada com raio maior que 16px, exceto avatar, que e circulo.

## Components

- **button** - a acao principal. Texto no infinitivo, o verbo da acao:
  "Salvar", "Enviar proposta". Nunca "Clique aqui" nem "Ok".
- **buttonSecondary** - tudo que nao e a acao principal. So contorno.
- **card** - um assunto por card. Se tem dois, sao dois cards.
- **caption** - legenda e texto de apoio. Sempre em muted.
- **alert** - erro e confirmacao de coisa destrutiva. So aqui entra o danger.

Duas regras que valem mesmo sem token proprio:

- **campo de formulario** - rotulo sempre visivel em cima. Placeholder nao e
  rotulo.
- **estado vazio** - toda lista tem um: uma frase do que vai aparecer ali e o
  botao que faz aparecer.

## Do's and Don'ts

**Nao faca - as tres coisas que denunciam tela feita por IA:**

1. **Gradiente roxo/azul** no fundo ou no botao. Use {colors.primary} chapado.
2. **Sombra em tudo.** Card com sombra, botao com sombra, input com sombra.
   Use borda de 1px.
3. **Emoji como icone** e badge colorido em cada item da lista.

**Faca:**

1. Uma acao primaria por tela. O resto e texto ou botao secundario.
2. Todo espacamento multiplo de 8.
3. Texto em {colors.onSurface} sobre {colors.surface} - se voce precisou de uma
   cor nova pra dar destaque, o problema e a hierarquia, nao a cor.