import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styles from "../styles/Account.module.css";
import type { Address } from "../types/customer/Address";
import type { CreditCard } from "../types/customer/CreditCard";
import { getCustomerById, updateCustomer, deactivateCustomer } from "../services/customerService";
import { getAddresses, createAddress, updateAddress, deleteAddress } from "../services/addressService";
import { getPhones, updatePhone } from "../services/phoneService";
import { getCreditCards, createCreditCard, updateCreditCard, deleteCreditCard } from "../services/creditCardService";
import { IMaskInput } from 'react-imask';

function formatCpf(cpf?: string): string {
  if (!cpf) return "";
  return cpf.replace(/\D/g, "").replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
}

function formatPhone(areaCode?: string, number?: string): string {
  const cleanNumber = (number || "").replace(/\D/g, "");
  const formattedNumber = cleanNumber.length === 9
    ? cleanNumber.replace(/(\d{5})(\d{4})/, "$1-$2")
    : cleanNumber.replace(/(\d{4})(\d{4})/, "$1-$2");
  return `(${areaCode || ""}) ${formattedNumber}`;
}

function formatCep(zipCode?: string): string {
  if (!zipCode) return "";
  return zipCode.replace(/\D/g, "").replace(/(\d{5})(\d{3})/, "$1-$2");
}

// Extrai ano/mês/dia diretamente da string ISO, sem passar por new Date(),
// que interpreta datas sem horário como UTC e "recua" um dia em fusos negativos (ex: Brasil).
function formatBirthDate(isoDate?: string): string {
  if (!isoDate) return "-";
  const [year, month, day] = isoDate.split("T")[0].split("-");
  return `${day}/${month}/${year}`;
}

function Account() {
  const navigate = useNavigate();

  // ── dados do backend ───────────────────────────────────────────────
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [phones, setPhones] = useState<any[]>([]);
  const [deliveryAddresses, setDeliveryAddresses] = useState<Address[]>([]);
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);

  // ── edição de dados pessoais ───────────────────────────────────────
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<any>({});

  // ── inativação ─────────────────────────────────────────────────────
  const [showInactivateModal, setShowInactivateModal] = useState(false);
  const [isInactivated, setIsInactivated] = useState(false);

  // ── alterar senha ──────────────────────────────────────────────────
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // ── endereços ──────────────────────────────────────────────────────
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [addressForm, setAddressForm] = useState({
    identifierName: "", residenceType: "", streetType: "", street: "",
    number: "", complement: "", neighborhood: "", city: "",
    state: "", country: "Brasil", zipCode: "", notes: "",
  });

  // ── cartões ────────────────────────────────────────────────────────
  const [showCardModal, setShowCardModal] = useState(false);
  const [cardForm, setCardForm] = useState({
    cardNumber: "", holderName: "", brand: "",
    expirationMonth: "", expirationYear: "", cvv: "",
  });

  // ── telefone ───────────────────────────────────────────────────────
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [editingPhoneId, setEditingPhoneId] = useState<number | null>(null);
  const [phoneForm, setPhoneForm] = useState({
    type: "", areaCode: "", number: "",
  });

  // ── carregar dados do backend ──────────────────────────────────────
  useEffect(() => {
    const stored = sessionStorage.getItem('customer');
    if (!stored) {
      navigate('/');
      return;
    }
    const logged = JSON.parse(stored);

    async function loadData() {
      try {
        const data = await getCustomerById(logged.id);
        setCustomer(data);
        setEditData({
          name: data.name,
          email: data.email,
          gender: data.gender || '',
          birthDate: data.birthDate ? data.birthDate.split('T')[0] : '',
          cpf: data.cpf,
        });

        const phonesData = await getPhones(logged.id);
        setPhones(phonesData);

        const addressesData = await getAddresses(logged.id);
        setDeliveryAddresses(addressesData);

        const cardsData = await getCreditCards(logged.id);
        setCreditCards(cardsData);

      } catch {
        navigate('/');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [navigate]);

  // ── handlers ───────────────────────────────────────────────────────

  async function handleSaveEdit() {
    if (!editData.name || !editData.email) {
      alert("Preencha todos os campos obrigatórios.");
      return;
    }
    try {
      await updateCustomer(customer.id, {
        name: editData.name,
        email: editData.email,
        gender: editData.gender,
        birthDate: editData.birthDate,
      });
      setCustomer({ ...customer, ...editData });
      setIsEditing(false);
      alert("Dados atualizados com sucesso!");
    } catch {
      alert("Erro ao atualizar dados.");
    }
  }

  function handleCancelEdit() {
    setEditData({
      name: customer.name,
      email: customer.email,
      gender: customer.gender || '',
      birthDate: customer.birthDate ? customer.birthDate.split('T')[0] : '',
      cpf: customer.cpf,
    });
    setIsEditing(false);
  }

  async function handleInactivate() {
    try {
      await deactivateCustomer(customer.id);
      sessionStorage.removeItem('customer');
      setIsInactivated(true);
      setShowInactivateModal(false);
    } catch {
      alert("Erro ao inativar conta.");
    }
  }

  async function handleChangePassword() {
    if (!passwordForm.newPassword || !passwordForm.confirmPassword) {
      setPasswordError("Preencha todos os campos.");
      return;
    }
    if (passwordForm.newPassword.length < 8 ||
        !/[A-Z]/.test(passwordForm.newPassword) ||
        !/[a-z]/.test(passwordForm.newPassword) ||
        !/[!@#$%^&*()_+\-=\[\]{};':"|,.<>\/?]/.test(passwordForm.newPassword)) {
      setPasswordError("A senha deve ter no mínimo 8 caracteres, maiúsculas, minúsculas e caracteres especiais.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError("As senhas não coincidem.");
      return;
    }
    try {
      await updateCustomer(customer.id, {
        password: passwordForm.newPassword,
        confirmPassword: passwordForm.confirmPassword,
      });
      setPasswordError(null);
      setShowPasswordModal(false);
      setPasswordForm({ newPassword: "", confirmPassword: "" });
      alert("Senha alterada com sucesso!");
    } catch {
      setPasswordError("Erro ao alterar senha.");
    }
  }

  function handleEditPhone(phone: any) {
    setEditingPhoneId(phone.id);
    setPhoneForm({
      type: phone.type || "",
      areaCode: phone.areaCode || "",
      number: phone.number || "",
    });
    setShowPhoneModal(true);
  }

  async function handleSavePhone() {
    if (!phoneForm.type || !phoneForm.areaCode || !phoneForm.number) {
      alert("Preencha todos os campos do telefone.");
      return;
    }
    try {
      if (editingPhoneId) {
        await updatePhone(customer.id, editingPhoneId, {
          type: phoneForm.type,
          areaCode: phoneForm.areaCode.replace(/\D/g, ''),
          number: phoneForm.number.replace(/\D/g, ''),
        });
      }
      const updated = await getPhones(customer.id);
      setPhones(updated);
      setShowPhoneModal(false);
    } catch {
      alert("Erro ao salvar telefone.");
    }
  }

  function handleNewAddress() {    setEditingAddressId(null);
    setAddressForm({
      identifierName: "", residenceType: "", streetType: "", street: "",
      number: "", complement: "", neighborhood: "", city: "",
      state: "", country: "Brasil", zipCode: "", notes: "",
    });
    setShowAddressModal(true);
  }

  function handleEditAddress(address: any) {
    setEditingAddressId(address.id);
    setAddressForm({
      identifierName: address.identifierName || "",
      residenceType: address.residenceType || "",
      streetType: address.streetType || "",
      street: address.street || "",
      number: address.number || "",
      complement: address.complement || "",
      neighborhood: address.neighborhood || "",
      city: address.city || "",
      state: address.state || "",
      country: address.country || "Brasil",
      zipCode: address.zipCode || "",
      notes: address.notes || "",
    });
    setShowAddressModal(true);
  }

  async function handleSaveAddress() {
    if (!addressForm.identifierName || !addressForm.street || !addressForm.number || !addressForm.city || !addressForm.zipCode) {
      alert("Preencha os campos obrigatórios do endereço.");
      return;
    }
    try {
      if (editingAddressId) {
        await updateAddress(customer.id, editingAddressId, addressForm);
      } else {
        await createAddress(customer.id, addressForm);
      }
      const updated = await getAddresses(customer.id);
      setDeliveryAddresses(updated);
      setShowAddressModal(false);
    } catch {
      alert("Erro ao salvar endereço.");
    }
  }

  async function handleSaveCard() {
    if (!cardForm.cardNumber || !cardForm.holderName || !cardForm.brand ||
        !cardForm.expirationMonth || !cardForm.expirationYear || !cardForm.cvv) {
      alert("Preencha todos os campos do cartão.");
      return;
    }
    try {
      await createCreditCard(customer.id, cardForm);
      const updated = await getCreditCards(customer.id);
      setCreditCards(updated);
      setShowCardModal(false);
      setCardForm({ cardNumber: "", holderName: "", brand: "", expirationMonth: "", expirationYear: "", cvv: "" });
    } catch {
      alert("Erro ao salvar cartão.");
    }
  }

  async function handleDeleteAddress(addressId: number) {
    if (!confirm("Deseja excluir este endereço?")) return;
    try {
      await deleteAddress(customer.id, addressId);
      const updated = await getAddresses(customer.id);
      setDeliveryAddresses(updated);
    } catch {
      alert("Erro ao excluir endereço.");
    }
  }

  async function handleDeleteCard(cardId: number) {
    if (!confirm("Deseja excluir este cartão?")) return;
    try {
      await deleteCreditCard(customer.id, cardId);
      const updated = await getCreditCards(customer.id);
      setCreditCards(updated);
    } catch {
      alert("Erro ao excluir cartão.");
    }
  }

  async function handleSetPreferredCard(cardId: number) {
    try {
      await updateCreditCard(customer.id, cardId, { isPreferred: true });
      const updated = await getCreditCards(customer.id);
      setCreditCards(updated);
    } catch {
      alert("Erro ao definir cartão preferencial.");
    }
  }

  function renderAddressCard(address: any) {
    return (
      <div key={address.id} className={styles.addressCard}>
        <p className={styles.addressName}>{address.identifierName}</p>
        <p className={styles.infoValue}>{address.residenceType} — {address.streetType} {address.street}, {address.number}</p>
        <p className={styles.infoValue}>{address.neighborhood} - {address.city}, {address.state}</p>
        <p className={styles.infoValue}>CEP: {formatCep(address.zipCode)}</p>
        <div className={`${styles.buttonRow} ${styles.buttonRowEnd}`}>
          <button className={styles.actionButton} onClick={() => handleEditAddress(address)}>Editar</button>
          <button className={styles.cancelButton} onClick={() => handleDeleteAddress(address.id)}>Excluir</button>
        </div>
      </div>
    );
  }

  // ── guards ─────────────────────────────────────────────────────────
  if (loading) {
    return <div className={`${styles.accountPage} ${styles.loadingState}`}>Carregando...</div>;
  }

  if (isInactivated) {
    return (
      <div className={styles.accountPage}>
        <p className={styles.accountTitle}>Conta Inativada</p>
        <div className={styles.addressCard}>
          <p className={styles.infoValue}>Sua conta foi inativada com sucesso.</p>
          <p className={styles.infoLabel}>Entre em contato com o suporte para reativar.</p>
        </div>
      </div>
    );
  }

  if (!customer) return null;

  // RN0021/RN0022 - separa endereços por tipo (identificado pelo nome do endereço)
  const billingAddresses = deliveryAddresses.filter((a: any) => a.identifierName === "Cobrança");
  const deliveryOnlyAddresses = deliveryAddresses.filter((a: any) => a.identifierName === "Entrega");
  const otherAddresses = deliveryAddresses.filter((a: any) => a.identifierName !== "Cobrança" && a.identifierName !== "Entrega");

  // ── render ─────────────────────────────────────────────────────────
  return (
    <div className={styles.accountPage}>
      <div className={styles.pageHeader}>
        <h1 className={styles.accountTitle}>Minha conta</h1>
        <p className={styles.pageSubtitle}>Gerencie seus dados pessoais, endereços e formas de pagamento</p>
      </div>

      {/* DADOS PESSOAIS */}
      <h4 className={styles.sectionTitle}>Dados Pessoais</h4>
      <div className={styles.addressCard}>
        {isEditing ? (
          <div className={styles.infoGrid}>
            <div>
              <p className={styles.infoLabel}>Nome</p>
              <input className={styles.editInput} value={editData.name} onChange={(e) => setEditData({ ...editData, name: e.target.value })} />
            </div>
            <div>
              <p className={styles.infoLabel}>E-mail</p>
              <input className={styles.editInput} value={editData.email} onChange={(e) => setEditData({ ...editData, email: e.target.value })} />
            </div>
            <div>
              <p className={styles.infoLabel}>CPF</p>
              <input className={styles.editInput} value={formatCpf(editData.cpf)} disabled />
            </div>
            <div>
              <p className={styles.infoLabel}>Gênero</p>
              <select className={styles.editInput} value={editData.gender} onChange={(e) => setEditData({ ...editData, gender: e.target.value })}>
                <option value="Masculino">Masculino</option>
                <option value="Feminino">Feminino</option>
                <option value="PrefiroNaoInformar">Prefiro não informar</option>
              </select>
            </div>
            <div>
              <p className={styles.infoLabel}>Data de nascimento</p>
              <input className={styles.editInput} type="date" value={editData.birthDate} onChange={(e) => setEditData({ ...editData, birthDate: e.target.value })} />
            </div>
          </div>
        ) : (
          <div className={styles.infoGrid}>
            <div>
              <p className={styles.infoLabel}>Nome</p>
              <p className={styles.infoValue}>{customer.name}</p>
            </div>
            <div>
              <p className={styles.infoLabel}>E-mail</p>
              <p className={styles.infoValue}>{customer.email}</p>
            </div>
            <div>
              <p className={styles.infoLabel}>CPF</p>
              <p className={styles.infoValue}>{formatCpf(customer.cpf)}</p>
            </div>
            <div>
              <p className={styles.infoLabel}>Gênero</p>
              <p className={styles.infoValue}>{customer.gender}</p>
            </div>
            <div>
              <p className={styles.infoLabel}>Data de nascimento</p>
              <p className={styles.infoValue}>
                {formatBirthDate(customer.birthDate)}
              </p>
            </div>
          </div>
        )}

        {isEditing ? (
          <div className={styles.buttonRow}>
            <button className={styles.actionButton} onClick={handleSaveEdit}>Salvar</button>
            <button className={styles.cancelButton} onClick={handleCancelEdit}>Cancelar</button>
          </div>
        ) : (
          <div className={`${styles.buttonRow} ${styles.buttonRowEnd}`}>
            <button className={styles.actionButton} onClick={() => setIsEditing(true)}>Editar dados</button>
            <button className={styles.cancelButton} onClick={() => setShowPasswordModal(true)}>Alterar senha</button>
          </div>
        )}
      </div>

      {/* TELEFONES */}
      <h4 className={styles.sectionTitle}>Telefones</h4>
      {phones.length === 0 && <p className={styles.noData}>Nenhum telefone cadastrado.</p>}
      {phones.map((phone: any) => (
        <div key={phone.id} className={styles.addressCard}>
          <div className={styles.infoGrid}>
            <div>
              <p className={styles.infoLabel}>Tipo</p>
              <p className={styles.infoValue}>{phone.type}</p>
            </div>
            <div>
              <p className={styles.infoLabel}>Número</p>
              <p className={styles.infoValue}>{formatPhone(phone.areaCode, phone.number)}</p>
            </div>
          </div>
          <div className={`${styles.buttonRow} ${styles.buttonRowEnd}`}>
            <button className={styles.actionButton} onClick={() => handleEditPhone(phone)}>Editar</button>
          </div>
        </div>
      ))}

      {showPhoneModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Editar telefone</h3>
            <select className={styles.editInput} value={phoneForm.type} onChange={(e) => setPhoneForm({ ...phoneForm, type: e.target.value })}>
              <option value="">Tipo</option>
              <option value="Celular">Celular</option>
              <option value="Residencial">Residencial</option>
              <option value="Comercial">Comercial</option>
            </select>
            <IMaskInput
              mask="00"
              className={styles.editInput}
              placeholder="DDD"
              value={phoneForm.areaCode}
              onAccept={(value: string) => setPhoneForm({ ...phoneForm, areaCode: value })}
            />
            <IMaskInput
              mask="00000-0000"
              className={styles.editInput}
              placeholder="Número"
              value={phoneForm.number}
              onAccept={(value: string) => setPhoneForm({ ...phoneForm, number: value })}
            />
            <div className={styles.buttonRow}>
              <button className={styles.actionButton} onClick={handleSavePhone}>Salvar</button>
              <button className={styles.cancelButton} onClick={() => setShowPhoneModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ENDEREÇOS */}
      <h4 className={styles.sectionTitle}>Endereços</h4>
      {deliveryAddresses.length === 0 && <p className={styles.noData}>Nenhum endereço cadastrado.</p>}

      {billingAddresses.length > 0 && (
        <>
          <p className={styles.addressGroupTitle}>Endereço de Cobrança</p>
          {billingAddresses.map(renderAddressCard)}
        </>
      )}

      {deliveryOnlyAddresses.length > 0 && (
        <>
          <p className={styles.addressGroupTitle}>Endereço de Entrega</p>
          {deliveryOnlyAddresses.map(renderAddressCard)}
        </>
      )}

      {otherAddresses.length > 0 && (
        <>
          <p className={styles.addressGroupTitle}>Outros Endereços</p>
          {otherAddresses.map(renderAddressCard)}
        </>
      )}

      <button className={styles.actionButton} onClick={handleNewAddress}>Novo endereço</button>

      {showAddressModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>{editingAddressId ? "Editar endereço" : "Novo endereço"}</h3>
            <select className={styles.editInput} value={addressForm.identifierName} onChange={(e) => setAddressForm({ ...addressForm, identifierName: e.target.value })}>
              <option value="">Tipo de endereço</option>
              <option value="Cobrança">Endereço de Cobrança</option>
              <option value="Entrega">Endereço de Entrega</option>
            </select>
            <input className={styles.editInput} placeholder="Tipo de residência (ex: Casa, Apartamento)" value={addressForm.residenceType} onChange={(e) => setAddressForm({ ...addressForm, residenceType: e.target.value })} />
            <select className={styles.editInput} value={addressForm.streetType} onChange={(e) => setAddressForm({ ...addressForm, streetType: e.target.value })}>
              <option value="">Tipo logradouro</option>
              <option value="Rua">Rua</option>
              <option value="Avenida">Avenida</option>
              <option value="Travessa">Travessa</option>
              <option value="Alameda">Alameda</option>
            </select>
            <input className={styles.editInput} placeholder="Logradouro" value={addressForm.street} onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })} />
            <input className={styles.editInput} placeholder="Número" value={addressForm.number} onChange={(e) => setAddressForm({ ...addressForm, number: e.target.value })} />
            <input className={styles.editInput} placeholder="Complemento (opcional)" value={addressForm.complement} onChange={(e) => setAddressForm({ ...addressForm, complement: e.target.value })} />
            <input className={styles.editInput} placeholder="Bairro" value={addressForm.neighborhood} onChange={(e) => setAddressForm({ ...addressForm, neighborhood: e.target.value })} />
            <input className={styles.editInput} placeholder="Cidade" value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} />
            <input className={styles.editInput} placeholder="Estado (ex: SP)" value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} />
            <input className={styles.editInput} placeholder="País" value={addressForm.country} onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })} />
            <IMaskInput
              mask="00000-000"
              className={styles.editInput}
              placeholder="CEP"
              value={addressForm.zipCode}
              onAccept={(value: string) => setAddressForm({ ...addressForm, zipCode: value })}
            />
            <input className={styles.editInput} placeholder="Observações (opcional)" value={addressForm.notes} onChange={(e) => setAddressForm({ ...addressForm, notes: e.target.value })} />
            <div className={styles.buttonRow}>
              <button className={styles.actionButton} onClick={handleSaveAddress}>Salvar</button>
              <button className={styles.cancelButton} onClick={() => setShowAddressModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* CARTÕES */}
      <h4 className={styles.sectionTitle}>Cartões</h4>
      {creditCards.length === 0 && <p className={styles.noData}>Nenhum cartão cadastrado.</p>}
      {[...creditCards].sort((a, b) => Number(b.isPreferred) - Number(a.isPreferred)).map((card: any) => (
        <div key={card.id} className={styles.cardItem}>
          <div className={styles.cardItemTop}>
            <p className={styles.cardInfo}>{card.brand} **** {card.lastFourDigits} - {card.holderName}</p>
            {card.isPreferred && <span className={styles.preferred}>Preferencial</span>}
          </div>
          <div className={`${styles.buttonRow} ${styles.buttonRowEnd}`}>
            {!card.isPreferred && (
              <button className={styles.preferredButton} onClick={() => handleSetPreferredCard(card.id)}>
                Definir como preferencial
              </button>
            )}
            <button className={styles.cancelButton} onClick={() => handleDeleteCard(card.id)}>Excluir</button>
          </div>
        </div>
      ))}
      <button className={styles.actionButton} onClick={() => setShowCardModal(true)}>Novo cartão</button>

      {showCardModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Novo cartão</h3>
            <IMaskInput
              mask="0000 0000 0000 0000"
              className={styles.editInput}
              placeholder="Número do cartão"
              value={cardForm.cardNumber}
              onAccept={(value: string) => setCardForm({ ...cardForm, cardNumber: value.replace(/\s/g, '') })}
            />
            <input className={styles.editInput} placeholder="Nome impresso" value={cardForm.holderName} onChange={(e) => setCardForm({ ...cardForm, holderName: e.target.value })} />
            <select className={styles.editInput} value={cardForm.brand} onChange={(e) => setCardForm({ ...cardForm, brand: e.target.value })}>
              <option value="">Selecione a bandeira</option>
              <option value="Visa">Visa</option>
              <option value="Mastercard">Mastercard</option>
              <option value="Elo">Elo</option>
              <option value="American Express">American Express</option>
            </select>
            <IMaskInput
              mask="00"
              className={styles.editInput}
              placeholder="Mês (ex: 12)"
              value={cardForm.expirationMonth}
              onAccept={(value: string) => setCardForm({ ...cardForm, expirationMonth: value })}
            />
            <IMaskInput
              mask="0000"
              className={styles.editInput}
              placeholder="Ano (ex: 2027)"
              value={cardForm.expirationYear}
              onAccept={(value: string) => setCardForm({ ...cardForm, expirationYear: value })}
            />
            <input className={styles.editInput} type="password" placeholder="CVV" value={cardForm.cvv} onChange={(e) => setCardForm({ ...cardForm, cvv: e.target.value })} />
            <div className={styles.buttonRow}>
              <button className={styles.actionButton} onClick={handleSaveCard}>Salvar</button>
              <button className={styles.cancelButton} onClick={() => setShowCardModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* GERENCIAR CONTA */}
      <h4 className={styles.sectionTitle}>Gerenciar Conta</h4>
      <button className={styles.inactivateButton} onClick={() => setShowInactivateModal(true)}>
        Inativar minha conta
      </button>

      {showInactivateModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Inativar conta</h3>
            <p>Tem certeza que deseja inativar sua conta? Essa ação pode ser revertida entrando em contato com o suporte.</p>
            <button className={styles.inactivateButton} onClick={handleInactivate}>Sim, inativar</button>
            <button className={styles.cancelButton} onClick={() => setShowInactivateModal(false)}>Cancelar</button>
          </div>
        </div>
      )}

      {/* MODAL ALTERAR SENHA */}
      {showPasswordModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Alterar senha</h3>
            <input className={styles.editInput} type="password" placeholder="Nova senha" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} />
            <p className={styles.passwordHint}>Mínimo 8 caracteres, maiúsculas, minúsculas e especiais</p>
            <input className={styles.editInput} type="password" placeholder="Confirmar nova senha" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} />
            {passwordError && <p className={styles.passwordError}>{passwordError}</p>}
            <div className={styles.buttonRow}>
              <button className={styles.actionButton} onClick={handleChangePassword}>Salvar</button>
              <button className={styles.cancelButton} onClick={() => { setShowPasswordModal(false); setPasswordError(null); }}>Cancelar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Account;
