"use server";

import { revalidatePath } from "next/cache";
import { getPerfil } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { resolverCliente } from "@/lib/clientes-server";
import { FORMAS_PAGAMENTO, parseNumeroBR, type FormaPagamento } from "@/lib/configuracoes";
import { isDataISO, MARCA_SEGUNDA_FORMA } from "@/lib/financeiro";
import { normalizarTelefone } from "@/lib/clientes";
import { falha, mensagemErroBanco, sucesso, type AcaoState } from "@/lib/acoes";

export async function salvarLancamento(_: AcaoState, formData: FormData): Promise<AcaoState> {
  const perfil = await getPerfil();
  if (!perfil.ativo) return falha("Conta desativada.");

  const id = String(formData.get("id") ?? "") || null;
  const tipo = String(formData.get("tipo") ?? "");
  const data = String(formData.get("data") ?? "");
  const descricao = String(formData.get("descricao") ?? "").trim();
  const clienteNome = String(formData.get("cliente_nome") ?? "").trim() || null;
  const categoria = String(formData.get("categoria") ?? "").trim() || null;
  const valor = parseNumeroBR(String(formData.get("valor") ?? ""));
  const formaTexto = String(formData.get("forma_pagamento") ?? "");
  const parcelas = Number(formData.get("parcelas") ?? 1);
  const produtoTexto = String(formData.get("produto_id") ?? "");
  const quantidade = Number(formData.get("quantidade") ?? 1);
  // Mais produtos na mesma venda (venda nova): [{ produto_id, quantidade }]
  let outros: { produto_id: string; quantidade: number }[] = [];
  try {
    const bruto = JSON.parse(String(formData.get("outros_produtos") ?? "[]"));
    outros = Array.isArray(bruto) ? bruto : [];
  } catch {
    return falha("Produtos inválidos.");
  }
  // Observação (venda nova): vai no fim da descrição — ex.: "10 em dinheiro, resto no Pix"
  const observacao = String(formData.get("observacao") ?? "").trim().replace(/\s+/g, " ").slice(0, 200);
  // Pagou com duas formas (venda nova): 2ª forma + quanto foi nela; a 1ª fica com o resto
  const forma2Texto = String(formData.get("forma2") ?? "");
  const valor2 = formData.get("valor2") ? parseNumeroBR(String(formData.get("valor2"))) : null;
  const whatsapp = normalizarTelefone(String(formData.get("cliente_whatsapp") ?? "")) || null;

  if (tipo !== "entrada" && tipo !== "saida") return falha("Escolha entrada ou saída.");
  if (!isDataISO(data)) return falha("Data inválida.");
  if (valor == null || valor < 0) return falha("Valor inválido. Exemplo: 55,00");
  if (!descricao) return falha("Descreva o lançamento. Ex.: Design + buço");
  if (whatsapp && (whatsapp.length < 10 || whatsapp.length > 11))
    return falha("WhatsApp com DDD, ex.: (85) 99999-8888");

  let forma: FormaPagamento | null = null;
  if (tipo === "entrada" && valor > 0) {
    if (!(formaTexto in FORMAS_PAGAMENTO)) return falha("Escolha a forma de pagamento.");
    forma = formaTexto as FormaPagamento;
  }
  const nParcelas = forma === "credito_parcelado" ? parcelas : 1;
  if (forma === "credito_parcelado" && (!Number.isInteger(nParcelas) || nParcelas < 2 || nParcelas > 12))
    return falha("Escolha o número de parcelas.");

  const dividir = !id && tipo === "entrada" && forma !== null && formData.get("dividir") === "1";
  let forma2: FormaPagamento | null = null;
  if (dividir) {
    if (!(forma2Texto in FORMAS_PAGAMENTO) || forma2Texto === "credito_parcelado")
      return falha("Escolha a 2ª forma de pagamento.");
    if (valor2 == null || valor2 <= 0 || valor2 >= valor)
      return falha("Valor da 2ª forma: maior que zero e menor que o total.");
    forma2 = forma2Texto as FormaPagamento;
  }
  const valor1 = dividir && valor2 != null ? Math.round((valor - valor2) * 100) / 100 : valor;
  const sufixoObs = !id && observacao ? ` — Obs: ${observacao}` : "";

  const ehVendaProduto =
    tipo === "entrada" && (categoria === "Produto" || categoria === "Curso") && produtoTexto !== "";
  if (ehVendaProduto && !/^[0-9a-f-]{36}$/i.test(produtoTexto)) return falha("Produto inválido.");
  if (ehVendaProduto && (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 999))
    return falha("Quantidade inválida.");

  const dados = {
    tipo,
    data,
    descricao: descricao + sufixoObs,
    cliente_nome: tipo === "entrada" ? clienteNome : null,
    categoria,
    valor: Math.round(valor1 * 100) / 100,
    forma_pagamento: forma,
    parcelas: nParcelas,
    produto_id: ehVendaProduto ? produtoTexto : null,
    quantidade: ehVendaProduto ? quantidade : 1,
  };

  const supabase = await createClient();

  // Liga (ou cadastra) a cliente pelo nome, sem duplicar: nome parecido pede confirmação.
  let clienteId: string | null = null;
  let clienteNova = false;
  if (dados.cliente_nome) {
    const r = await resolverCliente(supabase, dados.cliente_nome, {
      confirmarNova: formData.get("confirmar_nova") === "1",
      whatsapp,
    });
    if (!r.ok) return { ...falha(r.erro), parecidas: r.parecidas };
    clienteId = r.id;
    clienteNova = r.nova;
    dados.cliente_nome = r.nome;
  }
  const registro = clienteId ? { ...dados, cliente_id: clienteId } : dados;
  // 2ª parte do pagamento: outro lançamento, sem produto (o estoque baixa só uma vez)
  const segundaParte =
    dividir && forma2 && valor2 != null
      ? {
          ...registro,
          descricao: descricao + MARCA_SEGUNDA_FORMA,
          valor: Math.round(valor2 * 100) / 100,
          forma_pagamento: forma2,
          parcelas: 1,
          produto_id: null,
          quantidade: 1,
          criado_por: perfil.id,
        }
      : null;
  // Nova cliente: guarda o WhatsApp (sem apagar um número que já estava salvo)
  if (clienteId && whatsapp && !clienteNova)
    await supabase.from("clientes").update({ whatsapp }).eq("id", clienteId).is("whatsapp", null);

  // Venda com vários produtos: um lançamento por produto (o estoque baixa de cada um; a conferência
  // com o extrato soma os lançamentos da mesma cliente). O valor total é dividido pelo preço de tabela.
  if (!id && ehVendaProduto && outros.length > 0) {
    const itens = [{ produto_id: produtoTexto, quantidade }, ...outros];
    if (itens.length > 20) return falha("No máximo 20 produtos por venda.");
    for (const i of itens)
      if (!/^[0-9a-f-]{36}$/i.test(String(i.produto_id)) || !Number.isInteger(i.quantidade) || i.quantidade < 1 || i.quantidade > 999)
        return falha("Confira os produtos e as quantidades.");
    const { data: prods, error: eProd } = await supabase
      .from("produtos")
      .select("id, nome, preco")
      .in("id", [...new Set(itens.map((i) => i.produto_id))]);
    if (eProd) return falha(mensagemErroBanco(eProd));
    const info = new Map((prods ?? []).map((p) => [p.id as string, { nome: p.nome as string, preco: Number(p.preco) }]));
    if (itens.some((i) => !info.has(i.produto_id))) return falha("Produto não encontrado.");
    const tabela = itens.map((i) => info.get(i.produto_id)!.preco * i.quantidade);
    const somaTabela = tabela.reduce((t, v) => t + v, 0);
    const totalCentavos = Math.round(dados.valor * 100);
    // centavos por item, proporcional à tabela; a sobra do arredondamento vai para o último
    const centavos = tabela.map((v) => (somaTabela > 0 ? Math.round((totalCentavos * v) / somaTabela) : 0));
    centavos[centavos.length - 1] += totalCentavos - centavos.reduce((t, c) => t + c, 0);
    const linhas = itens.map((i, k) => {
      const { nome } = info.get(i.produto_id)!;
      return {
        ...registro,
        descricao: (i.quantidade > 1 ? `${i.quantidade}x ${nome}` : nome) + (k === 0 ? sufixoObs : ""),
        produto_id: i.produto_id,
        quantidade: i.quantidade,
        valor: centavos[k] / 100,
        forma_pagamento: centavos[k] > 0 ? dados.forma_pagamento : null,
        parcelas: centavos[k] > 0 ? dados.parcelas : 1,
        criado_por: perfil.id,
      };
    });
    const { error: eIns } = await supabase.from("lancamentos").insert(segundaParte ? [...linhas, segundaParte] : linhas);
    if (eIns) return falha(mensagemErroBanco(eIns));
    revalidatePath("/financeiro");
    revalidatePath("/produtos");
    revalidatePath("/clientes");
    return sucesso();
  }

  const { error, count } = id
    ? await supabase.from("lancamentos").update(registro, { count: "exact" }).eq("id", id)
    : await supabase
        .from("lancamentos")
        .insert(
          segundaParte ? [{ ...registro, criado_por: perfil.id }, segundaParte] : { ...registro, criado_por: perfil.id },
          { count: "exact" }
        );

  if (error) return falha(mensagemErroBanco(error));
  if (id && count === 0) return falha("Você só pode corrigir lançamentos feitos por você.");

  revalidatePath("/financeiro");
  revalidatePath("/produtos");
  revalidatePath("/clientes");
  return sucesso();
}

export async function alternarCancelamento(id: string, cancelado: boolean): Promise<AcaoState> {
  await getPerfil();
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("lancamentos")
    .update({ cancelado }, { count: "exact" })
    .eq("id", id);
  if (error) return falha(mensagemErroBanco(error));
  if (count === 0) return falha("Você só pode cancelar lançamentos feitos por você.");
  revalidatePath("/financeiro");
  revalidatePath("/produtos");
  return sucesso();
}
