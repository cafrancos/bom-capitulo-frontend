import { useEffect, useState } from "react";
import adminStyles from "../styles/Admin.module.css";
import styles from "../styles/AdminBooks.module.css";
import { apiErrorMessage } from "../services/orderService";
import { useBooks } from "../hooks/useBooks";
import { brl as formatBRL, parseMoney, toMoneyInput } from "../services/orderFormat";
import MoneyInput from "./MoneyInput";
import DateField from "./DateField";
import {
  activateBook, addStockEntry, createBook, getBookDomains, getBookHistory, getStockEntries, inactivateBook,
  runAutoInactivation, searchBooks, updateBook, type BookFilters, type BookForm,
} from "../services/bookService";
import type { AdminBook, BookDomains, BookStatusChange, StockEntry } from "../types/book/Book";

// Cadastro de livros: RF0011 (cadastrar), RF0012/RF0016 (inativar/ativar), RF0013 (inativação automática),
// RF0014 (alterar), RF0015 (consultar) e entrada em estoque com custo (RF0051/RN0050)

const brl = (value: number | null) => (value === null ? "—" : formatBRL(value));

// Só dígitos, até o tamanho máximo do campo
const onlyDigits = (value: string, maxLength: number) => value.replace(/\D/g, "").slice(0, maxLength);

// Número decimal com vírgula e até 2 casas (ponto digitado vira vírgula): "12.345" -> "12,34"
function decimalWithComma(value: string): string {
  const [integer, ...rest] = value.replace(/\./g, ",").replace(/[^\d,]/g, "").split(",");
  return rest.length > 0 ? `${integer.slice(0, 6)},${rest.join("").slice(0, 2)}` : integer.slice(0, 6);
}

// 0.5 -> "0,5", para exibir as dimensões cadastradas com vírgula
const toDecimalInput = (value: number) => String(value).replace(".", ",");
const today = () => new Date().toISOString().slice(0, 10);

const EMPTY_FILTERS: BookFilters = { status: "ALL" };

function AdminBooks() {
  const { refreshBooks } = useBooks();
  const [domains, setDomains] = useState<BookDomains | null>(null);
  const [books, setBooks] = useState<AdminBook[]>([]);
  const [filters, setFilters] = useState<BookFilters>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState<{ book: AdminBook | null } | null>(null);
  const [statusModal, setStatusModal] = useState<{ book: AdminBook; action: "inactivate" | "activate" } | null>(null);
  const [entryModal, setEntryModal] = useState<AdminBook | null>(null);
  const [historyModal, setHistoryModal] = useState<AdminBook | null>(null);

  useEffect(() => {
    getBookDomains().then(setDomains).catch(err => setError(apiErrorMessage(err, "Não foi possível carregar as tabelas de domínio.")));
  }, []);

  // RF0015 - a consulta é refeita a cada mudança nos filtros (combinados ou isolados)
  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const found = await searchBooks(filters);
        if (active) { setBooks(found); setError(null); }
      } catch (err) {
        if (active) setError(apiErrorMessage(err, "Não foi possível consultar os livros."));
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [filters, reloadKey]);

  function done(message: string) {
    setNotice(message);
    setReloadKey(key => key + 1);
    refreshBooks();
  }

  function setFilter(key: keyof BookFilters, value: string) {
    setFilters(current => ({ ...current, [key]: value }));
  }

  async function handleAutoInactivation() {
    try {
      const result = await runAutoInactivation();
      done(result.inactivated.length === 0
        ? `Inativação automática executada: nenhum livro sem estoque com vendas abaixo de ${brl(result.minSalesValue)} nos últimos ${result.days} dias.`
        : `Inativados como FORA DE MERCADO: ${result.inactivated.map(book => `#${book.id} ${book.title}`).join(", ")}.`);
    } catch (err) {
      setNotice(apiErrorMessage(err, "Não foi possível executar a inativação automática."));
    }
  }

  return (
    <div data-testid="admin-books">
      <div className={adminStyles.toolbar}>
        <span className={adminStyles.resultCount}>{books.length} livro(s)</span>
        <div className={styles.actions}>
          <button className={adminStyles.ghostButton} onClick={handleAutoInactivation}>Executar inativação automática</button>
          <button className={adminStyles.actionButton} disabled={!domains} onClick={() => setForm({ book: null })}>Cadastrar livro</button>
        </div>
      </div>

      {notice && <p className={styles.notice} role="status">{notice}</p>}

      {/* RF0015 - filtros por qualquer campo de identificação */}
      <div className={styles.filters}>
        <div className={styles.field}>
          <label htmlFor="f-status">Situação</label>
          <select id="f-status" className={styles.select} value={filters.status} onChange={e => setFilter("status", e.target.value)}>
            <option value="ALL">Todos</option>
            <option value="ACTIVE">Ativos</option>
            <option value="INACTIVE">Inativos</option>
          </select>
        </div>
        {([
          ["id", "Código"], ["title", "Título"], ["author", "Autor"], ["publisher", "Editora"],
          ["year", "Ano"], ["edition", "Edição"], ["isbn", "ISBN"], ["barcode", "Código de barras"],
        ] as const).map(([key, label]) => (
          <div className={styles.field} key={key}>
            <label htmlFor={`f-${key}`}>{label}</label>
            <input id={`f-${key}`} className={styles.input} value={filters[key] ?? ""} onChange={e => setFilter(key, e.target.value)} />
          </div>
        ))}
        <div className={styles.field}>
          <label htmlFor="f-category">Categoria</label>
          <select id="f-category" className={styles.select} value={filters.category ?? ""} onChange={e => setFilter("category", e.target.value)}>
            <option value="">Todas</option>
            {domains?.categories.map(category => <option key={category.id} value={category.name}>{category.name}</option>)}
          </select>
        </div>
        <div className={styles.field}>
          <label htmlFor="f-group">Grupo de precificação</label>
          <select id="f-group" className={styles.select} value={filters.pricingGroup ?? ""} onChange={e => setFilter("pricingGroup", e.target.value)}>
            <option value="">Todos</option>
            {domains?.pricingGroups.map(group => <option key={group.id} value={group.name}>{group.name}</option>)}
          </select>
        </div>
        <div className={styles.field}>
          <span className={styles.fieldLabel}>&nbsp;</span>
          <button className={adminStyles.ghostButton} onClick={() => setFilters(EMPTY_FILTERS)}>Limpar filtros</button>
        </div>
      </div>

      {error && <p className={styles.error}>{error}</p>}
      {loading && <p className={adminStyles.noData}>Carregando...</p>}
      {!loading && books.length === 0 && <p className={adminStyles.noData}>Nenhum livro encontrado com esses filtros.</p>}

      {!loading && books.length > 0 && (
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Código</th><th>Livro</th><th>Categorias</th><th>Editora / ano</th><th>Grupo</th>
                <th>Valor de venda</th><th>Estoque</th><th>Situação</th><th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {books.map(book => (
                <tr key={book.id} data-book-id={book.id} className={book.active ? "" : styles.inactiveRow}>
                  <td>{book.id}</td>
                  <td><strong>{book.title}</strong><div className={styles.muted}>{book.author}</div><div className={styles.muted}>ISBN {book.isbn}</div></td>
                  <td>{book.categories.join(", ")}</td>
                  <td>{book.publisher}<div className={styles.muted}>{book.year} · {book.edition}</div></td>
                  <td>{book.pricingGroup}<div className={styles.muted}>{book.marginPercent !== null ? `margem ${book.marginPercent}%` : ""}</div></td>
                  <td>
                    {brl(book.price)}
                    {book.manualPrice !== null && <div><span className={`${styles.badge} ${styles.badgeManual}`}>{book.priceAuthorizedBy ? `autorizado por ${book.priceAuthorizedBy}` : "valor manual"}</span></div>}
                    <div className={styles.muted}>{book.maxCost !== null ? `custo ${brl(book.maxCost)}` : "sem entrada em estoque"}</div>
                  </td>
                  <td>{book.stockQuantity}</td>
                  <td><span className={`${styles.badge} ${book.active ? styles.badgeActive : styles.badgeInactive}`}>{book.active ? "Ativo" : "Inativo"}</span></td>
                  <td>
                    <div className={styles.rowActions}>
                      <button className={styles.smallButton} onClick={() => setForm({ book })}>Alterar</button>
                      <button className={styles.smallButton} onClick={() => setEntryModal(book)}>Entrada em estoque</button>
                      <button className={styles.smallButton} onClick={() => setHistoryModal(book)}>Histórico</button>
                      {book.active
                        ? <button className={`${styles.smallButton} ${styles.smallDanger}`} onClick={() => setStatusModal({ book, action: "inactivate" })}>Inativar</button>
                        : <button className={styles.smallButton} onClick={() => setStatusModal({ book, action: "activate" })}>Ativar</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {form && domains && (
        <BookFormModal
          domains={domains}
          book={form.book}
          onClose={() => setForm(null)}
          onSaved={saved => { setForm(null); done(form.book ? `Livro #${saved.id} alterado.` : `Livro #${saved.id} cadastrado. Faça a entrada em estoque para ele ganhar valor de venda e aparecer no catálogo.`); }}
        />
      )}
      {statusModal && domains && (
        <StatusModal
          domains={domains}
          book={statusModal.book}
          action={statusModal.action}
          onClose={() => setStatusModal(null)}
          onSaved={saved => { setStatusModal(null); done(`Livro #${saved.id} ${saved.active ? "ativado" : "inativado"}.`); }}
        />
      )}
      {entryModal && domains && (
        <StockEntryModal
          domains={domains}
          book={entryModal}
          onClose={() => setEntryModal(null)}
          onSaved={() => { setEntryModal(null); done(`Entrada em estoque registrada para o livro #${entryModal.id}.`); }}
        />
      )}
      {historyModal && <HistoryModal book={historyModal} onClose={() => setHistoryModal(null)} />}
    </div>
  );
}

// ── RF0011/RF0014 - formulário de cadastro e alteração (RN0011: todos os campos obrigatórios) ──

function BookFormModal({ domains, book, onClose, onSaved }: {
  domains: BookDomains; book: AdminBook | null; onClose: () => void; onSaved: (book: AdminBook) => void;
}) {
  const [data, setData] = useState({
    title: book?.title ?? "",
    author: book?.author ?? "",
    categories: book?.categories ?? [],
    year: book ? String(book.year) : "",
    publisher: book?.publisher ?? "",
    edition: book?.edition ?? "",
    isbn: book?.isbn ?? "",
    pageCount: book ? String(book.pageCount) : "",
    synopsis: book?.synopsis ?? "",
    height: book ? toDecimalInput(book.dimensions.height) : "",
    width: book ? toDecimalInput(book.dimensions.width) : "",
    weight: book ? toDecimalInput(book.dimensions.weight) : "",
    depth: book ? toDecimalInput(book.dimensions.depth) : "",
    pricingGroupId: book?.pricingGroupId ? String(book.pricingGroupId) : "",
    barcode: book?.barcode ?? "",
    price: book?.manualPrice !== null && book?.manualPrice !== undefined ? toMoneyInput(book.manualPrice) : "",
    managerName: "",
    managerCode: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof data) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setData(current => ({ ...current, [key]: event.target.value }));
  // Máscaras: campos inteiros aceitam só dígitos (até maxLength); dimensões aceitam vírgula decimal
  const setDigits = (key: keyof typeof data, maxLength: number) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setData(current => ({ ...current, [key]: onlyDigits(event.target.value, maxLength) }));
  const setDecimal = (key: keyof typeof data) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setData(current => ({ ...current, [key]: decimalWithComma(event.target.value) }));
  const num = (value: string) => Number(value.replace(",", "."));

  function toggleCategory(name: string) {
    setData(current => ({
      ...current,
      categories: current.categories.includes(name) ? current.categories.filter(c => c !== name) : [...current.categories, name],
    }));
  }

  const typedPrice = data.price.trim() ? parseMoney(data.price) : null;
  const belowMargin = book?.calculatedPrice != null && typedPrice !== null && typedPrice < book.calculatedPrice;

  async function handleSave() {
    setError(null);
    setSaving(true);
    const payload: BookForm = {
      title: data.title, author: data.author, categories: data.categories, year: num(data.year),
      publisher: data.publisher, edition: data.edition, isbn: data.isbn.replace(/\D/g, ""), pageCount: num(data.pageCount),
      synopsis: data.synopsis,
      dimensions: { height: num(data.height), width: num(data.width), weight: num(data.weight), depth: num(data.depth) },
      pricingGroupId: num(data.pricingGroupId), barcode: data.barcode.replace(/\D/g, ""),
    };
    try {
      if (!book) {
        onSaved(await createBook(payload));
        return;
      }
      // RN0014 - valor de venda manual (abaixo da margem, só com o gerente de vendas)
      const priceChanged = typedPrice !== null && typedPrice !== book.manualPrice;
      const clearedPrice = typedPrice === null && book.manualPrice !== null;
      onSaved(await updateBook(book.id, {
        ...payload,
        ...(priceChanged ? { price: typedPrice, managerName: data.managerName || undefined, managerCode: data.managerCode || undefined } : {}),
        ...(clearedPrice ? { useCalculatedPrice: true } : {}),
      }));
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível salvar o livro."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={adminStyles.modalOverlay}>
      <div className={styles.formModal} role="dialog" aria-label={book ? "Alterar livro" : "Cadastrar livro"}>
        <h3>{book ? `Alterar livro #${book.id}` : "Cadastrar livro"}</h3>
        <p className={styles.muted}>Todos os campos são obrigatórios (RN0011). O código do livro é gerado pelo sistema.</p>

        <div className={styles.formGrid}>
          <div className={`${styles.field} ${styles.full}`}>
            <label htmlFor="b-title">Título</label>
            <input id="b-title" className={styles.input} value={data.title} onChange={set("title")} />
          </div>
          <div className={styles.field}>
            <label htmlFor="b-author">Autor</label>
            <input id="b-author" className={styles.input} list="authors" value={data.author} onChange={set("author")} />
            <datalist id="authors">{domains.authors.map(author => <option key={author.id} value={author.name} />)}</datalist>
          </div>
          <div className={styles.field}>
            <label htmlFor="b-publisher">Editora</label>
            <input id="b-publisher" className={styles.input} list="publishers" value={data.publisher} onChange={set("publisher")} />
            <datalist id="publishers">{domains.publishers.map(publisher => <option key={publisher.id} value={publisher.name} />)}</datalist>
          </div>
          <div className={`${styles.field} ${styles.full}`}>
            <span className={styles.fieldLabel}>Categorias (a primeira marcada é a principal - RN0012)</span>
            <div className={styles.checkGroup}>
              {domains.categories.map(category => {
                const on = data.categories.includes(category.name);
                return (
                  <label key={category.id} className={`${styles.check} ${on ? styles.checkOn : ""}`}>
                    <input type="checkbox" checked={on} onChange={() => toggleCategory(category.name)} />
                    {category.name}{on && data.categories[0] === category.name ? " (principal)" : ""}
                  </label>
                );
              })}
            </div>
          </div>
          <div className={styles.field}>
            <label htmlFor="b-year">Ano</label>
            <input id="b-year" className={styles.input} inputMode="numeric" placeholder="AAAA" value={data.year} onChange={setDigits("year", 4)} />
          </div>
          <div className={styles.field}>
            <label htmlFor="b-edition">Edição</label>
            <input id="b-edition" className={styles.input} value={data.edition} onChange={set("edition")} />
          </div>
          <div className={styles.field}>
            <label htmlFor="b-isbn">ISBN (10 ou 13 dígitos)</label>
            <input id="b-isbn" className={styles.input} inputMode="numeric" value={data.isbn} onChange={setDigits("isbn", 13)} />
          </div>
          <div className={styles.field}>
            <label htmlFor="b-barcode">Código de barras</label>
            <input id="b-barcode" className={styles.input} inputMode="numeric" value={data.barcode} onChange={setDigits("barcode", 14)} />
          </div>
          <div className={styles.field}>
            <label htmlFor="b-pages">Número de páginas</label>
            <input id="b-pages" className={styles.input} inputMode="numeric" value={data.pageCount} onChange={setDigits("pageCount", 5)} />
          </div>
          <div className={styles.field}>
            <label htmlFor="b-group">Grupo de precificação</label>
            <select id="b-group" className={styles.select} value={data.pricingGroupId} onChange={set("pricingGroupId")}>
              <option value="">Selecione</option>
              {domains.pricingGroups.map(group => <option key={group.id} value={group.id}>{group.name} (margem {group.marginPercent}%)</option>)}
            </select>
          </div>
          <div className={`${styles.field} ${styles.full}`}>
            <span className={styles.fieldLabel}>Dimensões</span>
            <div className={styles.dimensions}>
              <input aria-label="Altura (cm)" placeholder="Altura (cm)" className={styles.input} inputMode="decimal" value={data.height} onChange={setDecimal("height")} />
              <input aria-label="Largura (cm)" placeholder="Largura (cm)" className={styles.input} inputMode="decimal" value={data.width} onChange={setDecimal("width")} />
              <input aria-label="Profundidade (cm)" placeholder="Profundidade (cm)" className={styles.input} inputMode="decimal" value={data.depth} onChange={setDecimal("depth")} />
              <input aria-label="Peso (kg)" placeholder="Peso (kg)" className={styles.input} inputMode="decimal" value={data.weight} onChange={setDecimal("weight")} />
            </div>
          </div>
          <div className={`${styles.field} ${styles.full}`}>
            <label htmlFor="b-synopsis">Sinopse</label>
            <textarea id="b-synopsis" className={styles.textarea} value={data.synopsis} onChange={set("synopsis")} />
          </div>

          {book && (
            <div className={`${styles.full} ${styles.priceBox}`}>
              <span className={styles.fieldLabel}>Valor de venda (RF0052 / RN0014)</span>
              <p className={styles.muted}>
                Calculado pelo grupo: {brl(book.calculatedPrice)} (maior custo {brl(book.maxCost)} + margem {book.marginPercent ?? "—"}%).
                Deixe em branco para usar o valor calculado.
              </p>
              <div className={styles.formGrid} style={{ margin: "8px 0 0" }}>
                <div className={styles.field}>
                  <label htmlFor="b-price">Valor de venda manual (R$)</label>
                  <MoneyInput id="b-price" className={styles.input} value={data.price} onChange={price => setData(current => ({ ...current, price }))} disabled={book.calculatedPrice === null} />
                </div>
                {belowMargin && (
                  <>
                    <p className={`${styles.full} ${styles.error}`}>Abaixo da margem do grupo: é necessária a autorização de um gerente de vendas.</p>
                    <div className={styles.field}>
                      <label htmlFor="b-manager">Gerente de vendas</label>
                      <input id="b-manager" className={styles.input} value={data.managerName} onChange={set("managerName")} />
                    </div>
                    <div className={styles.field}>
                      <label htmlFor="b-manager-code">Código de autorização</label>
                      <input id="b-manager-code" type="password" className={styles.input} value={data.managerCode} onChange={set("managerCode")} />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.footer}>
          <button className={adminStyles.modalButtonCancel} onClick={onClose}>Cancelar</button>
          <button className={adminStyles.modalButton} disabled={saving} onClick={handleSave}>{saving ? "Salvando..." : "Salvar"}</button>
        </div>
      </div>
    </div>
  );
}

// ── RF0012/RF0016 - inativação e ativação com categoria e justificativa (RN0015/RN0017) ──

function StatusModal({ domains, book, action, onClose, onSaved }: {
  domains: BookDomains; book: AdminBook; action: "inactivate" | "activate"; onClose: () => void; onSaved: (book: AdminBook) => void;
}) {
  const inactivating = action === "inactivate";
  // RN0016 - FORA DE MERCADO é da inativação automática
  const categories = inactivating
    ? domains.inactivationCategories.filter(category => category.name !== "FORA DE MERCADO")
    : domains.activationCategories;
  const [categoryId, setCategoryId] = useState("");
  const [justification, setJustification] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setError(null);
    setSaving(true);
    try {
      const run = inactivating ? inactivateBook : activateBook;
      onSaved(await run(book.id, Number(categoryId), justification));
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível alterar a situação do livro."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={adminStyles.modalOverlay}>
      <div className={styles.formModal} role="dialog" aria-label={inactivating ? "Inativar livro" : "Ativar livro"}>
        <h3>{inactivating ? "Inativar" : "Ativar"} “{book.title}”</h3>
        <p className={styles.muted}>{inactivating
          ? "O livro sai do catálogo e não pode mais ir para o carrinho."
          : "O livro volta para o catálogo do site."}</p>
        <div className={styles.formGrid}>
          <div className={`${styles.field} ${styles.full}`}>
            <label htmlFor="s-category">Categoria de {inactivating ? "inativação" : "ativação"}</label>
            <select id="s-category" className={styles.select} value={categoryId} onChange={e => setCategoryId(e.target.value)}>
              <option value="">Selecione</option>
              {categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </div>
          <div className={`${styles.field} ${styles.full}`}>
            <label htmlFor="s-justification">Justificativa</label>
            <textarea id="s-justification" className={styles.textarea} value={justification} onChange={e => setJustification(e.target.value)} />
          </div>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.footer}>
          <button className={adminStyles.modalButtonCancel} onClick={onClose}>Cancelar</button>
          <button className={inactivating ? adminStyles.denyButton : adminStyles.modalButton} disabled={saving} onClick={handleSave}>
            {inactivating ? "Inativar" : "Ativar"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── RF0051/RN0050 - entrada em estoque com quantidade, custo, fornecedor e data ──

function StockEntryModal({ domains, book, onClose, onSaved }: {
  domains: BookDomains; book: AdminBook; onClose: () => void; onSaved: () => void;
}) {
  const [entries, setEntries] = useState<StockEntry[]>([]);
  const [data, setData] = useState({ quantity: "", costValue: "", supplierId: "", entryDate: today() });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    getStockEntries(book.id).then(setEntries).catch(() => setEntries([]));
  }, [book.id]);

  const set = (key: keyof typeof data) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setData(current => ({ ...current, [key]: event.target.value }));

  async function handleSave() {
    setError(null);
    setSaving(true);
    try {
      await addStockEntry(book.id, {
        quantity: Number(data.quantity),
        costValue: parseMoney(data.costValue),
        supplierId: Number(data.supplierId),
        entryDate: data.entryDate,
      });
      onSaved();
    } catch (err) {
      setError(apiErrorMessage(err, "Não foi possível registrar a entrada."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className={adminStyles.modalOverlay}>
      <div className={styles.formModal} role="dialog" aria-label="Entrada em estoque">
        <h3>Entrada em estoque: “{book.title}”</h3>
        <p className={styles.muted}>
          O valor de venda usa o maior custo das entradas mais a margem do grupo {book.pricingGroup} (RN0051).
          Estoque atual: {book.stockQuantity} unidade(s).
        </p>
        <div className={styles.formGrid}>
          <div className={styles.field}>
            <label htmlFor="e-quantity">Quantidade</label>
            <input id="e-quantity" className={styles.input} inputMode="numeric" value={data.quantity} onChange={event => setData(current => ({ ...current, quantity: onlyDigits(event.target.value, 6) }))} />
          </div>
          <div className={styles.field}>
            <label htmlFor="e-cost">Valor de custo unitário (R$)</label>
            <MoneyInput id="e-cost" className={styles.input} value={data.costValue} onChange={costValue => setData(current => ({ ...current, costValue }))} />
          </div>
          <div className={styles.field}>
            <label htmlFor="e-supplier">Fornecedor</label>
            <select id="e-supplier" className={styles.select} value={data.supplierId} onChange={set("supplierId")}>
              <option value="">Selecione</option>
              {domains.suppliers.map(supplier => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
            </select>
          </div>
          <div className={styles.field}>
            <label htmlFor="e-date">Data de entrada</label>
            <DateField id="e-date" className={styles.input} value={data.entryDate} onChange={entryDate => setData(current => ({ ...current, entryDate }))} />
          </div>
        </div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.footer}>
          <button className={adminStyles.modalButtonCancel} onClick={onClose}>Fechar</button>
          <button className={adminStyles.modalButton} disabled={saving} onClick={handleSave}>Registrar entrada</button>
        </div>

        <h4 className={adminStyles.sectionTitle} style={{ marginTop: 20 }}>Entradas anteriores</h4>
        {entries.length === 0 ? <p className={styles.muted}>Nenhuma entrada registrada.</p> : (
          <table className={styles.table}>
            <thead><tr><th>Data</th><th>Quantidade</th><th>Custo</th><th>Fornecedor</th></tr></thead>
            <tbody>
              {entries.map(entry => (
                <tr key={entry.id}>
                  <td>{entry.entryDate.split("-").reverse().join("/")}</td>
                  <td>{entry.quantity}</td>
                  <td>{brl(entry.costValue)}</td>
                  <td>{entry.supplier.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// ── Histórico de inativações e ativações ──

function HistoryModal({ book, onClose }: { book: AdminBook; onClose: () => void }) {
  const [history, setHistory] = useState<BookStatusChange[] | null>(null);

  useEffect(() => {
    getBookHistory(book.id).then(setHistory).catch(() => setHistory([]));
  }, [book.id]);

  return (
    <div className={adminStyles.modalOverlay}>
      <div className={styles.formModal} role="dialog" aria-label="Histórico do livro">
        <h3>Histórico de “{book.title}”</h3>
        {history === null && <p className={styles.muted}>Carregando...</p>}
        {history?.length === 0 && <p className={styles.muted}>O livro nunca foi inativado ou ativado.</p>}
        {history && history.length > 0 && (
          <table className={styles.table} style={{ margin: "16px 0" }}>
            <thead><tr><th>Data</th><th>Ação</th><th>Categoria</th><th>Justificativa</th></tr></thead>
            <tbody>
              {history.map(change => (
                <tr key={change.id}>
                  <td>{new Date(change.createdAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</td>
                  <td>{change.action === "INACTIVATED" ? "Inativado" : "Ativado"}{change.automatic ? " (automático)" : ""}</td>
                  <td>{change.category.name}</td>
                  <td>{change.justification}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className={styles.footer}>
          <button className={adminStyles.modalButton} onClick={onClose}>Fechar</button>
        </div>
      </div>
    </div>
  );
}

export default AdminBooks;
