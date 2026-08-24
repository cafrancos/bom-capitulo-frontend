import { mockCustomers } from "../mocks/customer";
import { mockCoupons } from "../mocks/coupons";
import { useState } from "react";
import type { Address } from "../types/customer/Address";
import type { CreditCard } from "../types/customer/CreditCard";
import styles from "../styles/account.module.css";

function Account() {
  const customer = mockCustomers[0];
  const customerCoupons = mockCoupons.filter(c => c.customerId === customer.id);

   

  // estado de edição dos dados pessoais
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({
    name: customer.name,
    email: customer.email,
    gender: customer.gender,
    birthDate: customer.birthDate,
    cpf: customer.cpf,
    phoneType: customer.phones[0]?.type || "",
    phoneAreaCode: customer.phones[0]?.areaCode || "",
    phoneNumber: customer.phones[0]?.number || "",
  });

  // estado de inativação
  const [showInactivateModal, setShowInactivateModal] = useState(false);
  const [isInactivated, setIsInactivated] = useState(false);

  // estado de alterar senha
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // endereço residencial editável
  const [residentialAddr, setResidentialAddr] = useState(customer.residentialAddress);
  const [showResidentialModal, setShowResidentialModal] = useState(false);
  const [residentialForm, setResidentialForm] = useState({
    identifierName: customer.residentialAddress.identifierName,
    residenceType: customer.residentialAddress.residenceType,
    streetType: customer.residentialAddress.streetType,
    street: customer.residentialAddress.street,
    number: customer.residentialAddress.number,
    complement: customer.residentialAddress.complement || "",
    neighborhood: customer.residentialAddress.neighborhood,
    city: customer.residentialAddress.city,
    state: customer.residentialAddress.state,
    country: customer.residentialAddress.country,
    zipCode: customer.residentialAddress.zipCode,
    notes: customer.residentialAddress.notes || "",
  });

  // endereços de entrega editáveis
  const [deliveryAddresses, setDeliveryAddresses] = useState(customer.deliveryAddresses);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [addressForm, setAddressForm] = useState({
    identifierName: "", residenceType: "", streetType: "", street: "",
    number: "", complement: "", neighborhood: "", city: "",
    state: "", country: "Brasil", zipCode: "", notes: "",
  });

  // cartões editáveis
  const [creditCards, setCreditCards] = useState(customer.creditCards);
  const [showCardModal, setShowCardModal] = useState(false);
  const [cardForm, setCardForm] = useState({
    cardNumber: "", holderName: "", brand: "", expirationMonth: "", expirationYear: "", cvv: "",
  });

  function handleSaveEdit() {
    if (!editData.name || !editData.email || !editData.cpf) {
      alert("Preencha todos os campos obrigatórios.");
      return;
    }
    alert("Dados atualizados com sucesso!");
    setIsEditing(false);
  }

  function handleCancelEdit() {
    setEditData({
      name: customer.name,
      email: customer.email,
      gender: customer.gender,
      birthDate: customer.birthDate,
      cpf: customer.cpf,
      phoneType: customer.phones[0]?.type || "",
      phoneAreaCode: customer.phones[0]?.areaCode || "",
      phoneNumber: customer.phones[0]?.number || "",
    });
    setIsEditing(false);
  }

  function handleInactivate() {
    setIsInactivated(true);
    setShowInactivateModal(false);
  }

  function handleChangePassword() {
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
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
    setPasswordError(null);
    setShowPasswordModal(false);
    setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    alert("Senha alterada com sucesso!");
  }

  function handleSaveResidential() {
    if (!residentialForm.street || !residentialForm.number || !residentialForm.city || !residentialForm.zipCode) {
      alert("Preencha os campos obrigatórios do endereço.");
      return;
    }
    setResidentialAddr({
      ...residentialAddr,
      ...residentialForm,
      complement: residentialForm.complement || undefined,
      notes: residentialForm.notes || undefined,
    });
    setShowResidentialModal(false);
  }

  function handleNewAddress() {
    setEditingAddressId(null);
    setAddressForm({
      identifierName: "", residenceType: "", streetType: "", street: "",
      number: "", complement: "", neighborhood: "", city: "",
      state: "", country: "Brasil", zipCode: "", notes: "",
    });
    setShowAddressModal(true);
  }

  function handleEditAddress(address: Address) {
    setEditingAddressId(address.id);
    setAddressForm({
      identifierName: address.identifierName,
      residenceType: address.residenceType,
      streetType: address.streetType,
      street: address.street,
      number: address.number,
      complement: address.complement || "",
      neighborhood: address.neighborhood,
      city: address.city,
      state: address.state,
      country: address.country,
      zipCode: address.zipCode,
      notes: address.notes || "",
    });
    setShowAddressModal(true);
  }

  function handleSaveAddress() {
    if (!addressForm.street || !addressForm.number || !addressForm.city || !addressForm.zipCode) {
      alert("Preencha os campos obrigatórios do endereço.");
      return;
    }
    if (editingAddressId) {
      setDeliveryAddresses(deliveryAddresses.map(addr =>
        addr.id === editingAddressId
          ? { ...addr, ...addressForm, complement: addressForm.complement || undefined, notes: addressForm.notes || undefined }
          : addr
      ));
    } else {
      const newAddr: Address = {
        id: Date.now(),
        ...addressForm,
        complement: addressForm.complement || undefined,
        notes: addressForm.notes || undefined,
      };
      setDeliveryAddresses([...deliveryAddresses, newAddr]);
    }
    setShowAddressModal(false);
  }

  function handleSaveCard() {
    if (!cardForm.cardNumber || !cardForm.holderName || !cardForm.brand || !cardForm.expirationMonth || !cardForm.expirationYear || !cardForm.cvv) {
      alert("Preencha todos os campos do cartão.");
      return;
    }
    const allowedBrands = ["Visa", "Mastercard", "Elo", "American Express"];
    if (!allowedBrands.includes(cardForm.brand)) {
      alert("Bandeira não permitida. Aceitas: " + allowedBrands.join(", "));
      return;
    }
    const newCard: CreditCard = {
      id: Date.now(),
      token: "tok_" + Date.now(),
      lastFourDigits: cardForm.cardNumber.slice(-4),
      brand: cardForm.brand,
      holderName: cardForm.holderName,
      expirationMonth: cardForm.expirationMonth,
      expirationYear: cardForm.expirationYear,
      isPreferred: creditCards.length === 0,
      billingAddressId: residentialAddr.id,
      cvv: Number(cardForm.cvv),
    };
    setCreditCards([...creditCards, newCard]);
    setShowCardModal(false);
    setCardForm({ cardNumber: "", holderName: "", brand: "", expirationMonth: "", expirationYear: "", cvv: "" });
  }

  if (!customer) {
    return <p>Usuário não encontrado</p>;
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

  return (
    <div className={styles.accountPage}>
      <p className={styles.accountTitle}>Minha conta</p>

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
              <input className={styles.editInput} value={editData.cpf} onChange={(e) => setEditData({ ...editData, cpf: e.target.value })} />
            </div>
            <div>
              <p className={styles.infoLabel}>Gênero</p>
              <select className={styles.editInput} value={editData.gender} onChange={(e) => setEditData({ ...editData, gender: e.target.value })}>
                <option value="Masculino">Masculino</option>
                <option value="Feminino">Feminino</option>
                <option value="Outro">Outro</option>
              </select>
            </div>
            <div>
              <p className={styles.infoLabel}>Data de nascimento</p>
              <input className={styles.editInput} type="text" placeholder="dd/mm/aaaa" value={editData.birthDate.split("-").reverse().join("/")} onChange={(e) => setEditData({ ...editData, birthDate: e.target.value.split("/").reverse().join("-") })} />
            </div>
          </div>
        ) : (
          <div className={styles.infoGrid}>
            <div>
              <p className={styles.infoLabel}>Nome</p>
              <p className={styles.infoValue}>{editData.name}</p>
            </div>
            <div>
              <p className={styles.infoLabel}>E-mail</p>
              <p className={styles.infoValue}>{editData.email}</p>
            </div>
            <div>
              <p className={styles.infoLabel}>CPF</p>
              <p className={styles.infoValue}>{editData.cpf}</p>
            </div>
            <div>
              <p className={styles.infoLabel}>Gênero</p>
              <p className={styles.infoValue}>{editData.gender}</p>
            </div>
            <div>
              <p className={styles.infoLabel}>Data de nascimento</p>
              <p className={styles.infoValue}>{editData.birthDate.split("-").reverse().join("/")}</p>
            </div>
          </div>
        )}

        {isEditing ? (
          <div className={styles.buttonRow}>
            <button className={styles.actionButton} onClick={handleSaveEdit}>Salvar</button>
            <button className={styles.cancelButton} onClick={handleCancelEdit}>Cancelar</button>
          </div>
        ) : (
          <button className={styles.actionButton} onClick={() => setIsEditing(true)}>Editar dados</button>
        )}

        <button className={styles.actionButton} onClick={() => setShowPasswordModal(true)}>Alterar senha</button>
      </div>

      {/* TELEFONES */}
      <h4 className={styles.sectionTitle}>Telefones</h4>
      {isEditing ? (
        <div className={styles.addressCard}>
          <div className={styles.infoGrid}>
            <div>
              <p className={styles.infoLabel}>Tipo</p>
              <select className={styles.editInput} value={editData.phoneType} onChange={(e) => setEditData({ ...editData, phoneType: e.target.value })}>
                <option value="Celular">Celular</option>
                <option value="Residencial">Residencial</option>
                <option value="Comercial">Comercial</option>
              </select>
            </div>
            <div>
              <p className={styles.infoLabel}>DDD</p>
              <input className={styles.editInput} value={editData.phoneAreaCode} onChange={(e) => setEditData({ ...editData, phoneAreaCode: e.target.value })} />
            </div>
            <div>
              <p className={styles.infoLabel}>Número</p>
              <input className={styles.editInput} value={editData.phoneNumber} onChange={(e) => setEditData({ ...editData, phoneNumber: e.target.value })} />
            </div>
          </div>
        </div>
      ) : (
        customer.phones.map(phone => (
          <div key={phone.id} className={styles.addressCard}>
            <div className={styles.infoGrid}>
              <div>
                <p className={styles.infoLabel}>Tipo</p>
                <p className={styles.infoValue}>{phone.type}</p>
              </div>
              <div>
                <p className={styles.infoLabel}>Número</p>
                <p className={styles.infoValue}>({phone.areaCode}) {phone.number}</p>
              </div>
            </div>
          </div>
        ))
      )}

      {/* ENDEREÇO RESIDENCIAL */}
      <h4 className={styles.sectionTitle}>Endereço Residencial</h4>
      <div className={styles.addressCard}>
        <p className={styles.addressName}>{residentialAddr.identifierName}</p>
        <p className={styles.infoValue}>
          {residentialAddr.streetType} {residentialAddr.street}, {residentialAddr.number}
        </p>
        <p className={styles.infoValue}>
          {residentialAddr.neighborhood} - {residentialAddr.city}, {residentialAddr.state}
        </p>
        <p className={styles.infoValue}>CEP: {residentialAddr.zipCode}</p>
        <button className={styles.actionButton} onClick={() => setShowResidentialModal(true)}>Editar</button>
      </div>

      {showResidentialModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Editar endereço residencial</h3>
            <input className={styles.editInput} placeholder="Nome" value={residentialForm.identifierName} onChange={(e) => setResidentialForm({ ...residentialForm, identifierName: e.target.value })} />
            <input className={styles.editInput} placeholder="Tipo de residência" value={residentialForm.residenceType} onChange={(e) => setResidentialForm({ ...residentialForm, residenceType: e.target.value })} />
            <input className={styles.editInput} placeholder="Tipo logradouro" value={residentialForm.streetType} onChange={(e) => setResidentialForm({ ...residentialForm, streetType: e.target.value })} />
            <input className={styles.editInput} placeholder="Logradouro" value={residentialForm.street} onChange={(e) => setResidentialForm({ ...residentialForm, street: e.target.value })} />
            <input className={styles.editInput} placeholder="Número" value={residentialForm.number} onChange={(e) => setResidentialForm({ ...residentialForm, number: e.target.value })} />
            <input className={styles.editInput} placeholder="Complemento" value={residentialForm.complement} onChange={(e) => setResidentialForm({ ...residentialForm, complement: e.target.value })} />
            <input className={styles.editInput} placeholder="Bairro" value={residentialForm.neighborhood} onChange={(e) => setResidentialForm({ ...residentialForm, neighborhood: e.target.value })} />
            <input className={styles.editInput} placeholder="Cidade" value={residentialForm.city} onChange={(e) => setResidentialForm({ ...residentialForm, city: e.target.value })} />
            <input className={styles.editInput} placeholder="Estado" value={residentialForm.state} onChange={(e) => setResidentialForm({ ...residentialForm, state: e.target.value })} />
            <input className={styles.editInput} placeholder="País" value={residentialForm.country} onChange={(e) => setResidentialForm({ ...residentialForm, country: e.target.value })} />
            <input className={styles.editInput} placeholder="CEP" value={residentialForm.zipCode} onChange={(e) => setResidentialForm({ ...residentialForm, zipCode: e.target.value })} />
            <input className={styles.editInput} placeholder="Observações" value={residentialForm.notes} onChange={(e) => setResidentialForm({ ...residentialForm, notes: e.target.value })} />
            <div className={styles.buttonRow}>
              <button className={styles.actionButton} onClick={handleSaveResidential}>Salvar</button>
              <button className={styles.cancelButton} onClick={() => setShowResidentialModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* ENDEREÇOS DE ENTREGA */}
      <h4 className={styles.sectionTitle}>Endereços de Entrega</h4>
      {deliveryAddresses.length === 0 && (
        <p className={styles.noData}>Nenhum endereço de entrega cadastrado.</p>
      )}
      {deliveryAddresses.map(address => (
        <div key={address.id} className={styles.addressCard}>
          <p className={styles.addressName}>{address.identifierName}</p>
          <p className={styles.infoValue}>
            {address.streetType} {address.street}, {address.number}
          </p>
          <p className={styles.infoValue}>
            {address.neighborhood} - {address.city}, {address.state}
          </p>
          <p className={styles.infoValue}>CEP: {address.zipCode}</p>
          <button className={styles.actionButton} onClick={() => handleEditAddress(address)}>Editar</button>
        </div>
      ))}
      <button className={styles.actionButton} onClick={handleNewAddress}>Novo endereço</button>

      {showAddressModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>{editingAddressId ? "Editar endereço" : "Novo endereço"}</h3>
            <input className={styles.editInput} placeholder="Nome (ex: Casa, Trabalho)" value={addressForm.identifierName} onChange={(e) => setAddressForm({ ...addressForm, identifierName: e.target.value })} />
            <input className={styles.editInput} placeholder="Tipo de residência" value={addressForm.residenceType} onChange={(e) => setAddressForm({ ...addressForm, residenceType: e.target.value })} />
            <input className={styles.editInput} placeholder="Tipo logradouro" value={addressForm.streetType} onChange={(e) => setAddressForm({ ...addressForm, streetType: e.target.value })} />
            <input className={styles.editInput} placeholder="Logradouro" value={addressForm.street} onChange={(e) => setAddressForm({ ...addressForm, street: e.target.value })} />
            <input className={styles.editInput} placeholder="Número" value={addressForm.number} onChange={(e) => setAddressForm({ ...addressForm, number: e.target.value })} />
            <input className={styles.editInput} placeholder="Complemento" value={addressForm.complement} onChange={(e) => setAddressForm({ ...addressForm, complement: e.target.value })} />
            <input className={styles.editInput} placeholder="Bairro" value={addressForm.neighborhood} onChange={(e) => setAddressForm({ ...addressForm, neighborhood: e.target.value })} />
            <input className={styles.editInput} placeholder="Cidade" value={addressForm.city} onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })} />
            <input className={styles.editInput} placeholder="Estado" value={addressForm.state} onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })} />
            <input className={styles.editInput} placeholder="País" value={addressForm.country} onChange={(e) => setAddressForm({ ...addressForm, country: e.target.value })} />
            <input className={styles.editInput} placeholder="CEP" value={addressForm.zipCode} onChange={(e) => setAddressForm({ ...addressForm, zipCode: e.target.value })} />
            <input className={styles.editInput} placeholder="Observações" value={addressForm.notes} onChange={(e) => setAddressForm({ ...addressForm, notes: e.target.value })} />
            <div className={styles.buttonRow}>
              <button className={styles.actionButton} onClick={handleSaveAddress}>Salvar</button>
              <button className={styles.cancelButton} onClick={() => setShowAddressModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* CARTÕES */}
      <h4 className={styles.sectionTitle}>Cartões</h4>
      {creditCards.length === 0 && (
        <p className={styles.noData}>Nenhum cartão cadastrado.</p>
      )}
      {creditCards.map(card => (
        <div key={card.id} className={styles.cardItem}>
          <p className={styles.cardInfo}>
            {card.brand} **** {card.lastFourDigits} - {card.holderName}
          </p>
          {card.isPreferred && <span className={styles.preferred}>Preferencial</span>}
        </div>
      ))}
      <button className={styles.actionButton} onClick={() => setShowCardModal(true)}>Novo cartão</button>

      {showCardModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>Novo cartão</h3>
            <input className={styles.editInput} placeholder="Número do cartão" value={cardForm.cardNumber} onChange={(e) => setCardForm({ ...cardForm, cardNumber: e.target.value })} />
            <input className={styles.editInput} placeholder="Nome impresso" value={cardForm.holderName} onChange={(e) => setCardForm({ ...cardForm, holderName: e.target.value })} />
            <select className={styles.editInput} value={cardForm.brand} onChange={(e) => setCardForm({ ...cardForm, brand: e.target.value })}>
              <option value="">Selecione a bandeira</option>
              <option value="Visa">Visa</option>
              <option value="Mastercard">Mastercard</option>
              <option value="Elo">Elo</option>
              <option value="American Express">American Express</option>
            </select>
            <input className={styles.editInput} placeholder="Mês (ex: 12)" value={cardForm.expirationMonth} onChange={(e) => setCardForm({ ...cardForm, expirationMonth: e.target.value })} />
            <input className={styles.editInput} placeholder="Ano (ex: 2027)" value={cardForm.expirationYear} onChange={(e) => setCardForm({ ...cardForm, expirationYear: e.target.value })} />
            <input className={styles.editInput} type="password" placeholder="Código de segurança (CVV)" value={cardForm.cvv} onChange={(e) => setCardForm({ ...cardForm, cvv: e.target.value })} />
            
            

            <div className={styles.buttonRow}>
              <button className={styles.actionButton} onClick={handleSaveCard}>Salvar</button>
              <button className={styles.cancelButton} onClick={() => setShowCardModal(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {/* CUPONS */}
      <h4 className={styles.sectionTitle}>Meus Cupons</h4>
      {customerCoupons.length === 0 && (
        <p className={styles.noData}>Nenhum cupom disponível.</p>
      )}
      {customerCoupons.map(coupon => (
        <div key={coupon.id} className={styles.cardItem}>
          <div>
            <p>
              <span className={styles.infoLabel}>Código: </span>
              <span className={styles.infoValue}>{coupon.couponCode}</span>
            </p>
            <p>
              <span className={styles.infoLabel}>Tipo: </span>
              <span className={styles.infoValue}>
                {coupon.type === "PROMOTIONAL" ? "Promocional" : "Troca"}
              </span>
            </p>
            <p>
              <span className={styles.infoLabel}>Valor: </span>
              <span className={styles.infoValue}>R${coupon.couponValue.toFixed(2)}</span>
            </p>
            <p>
              <span className={styles.infoLabel}>Validade: </span>
              <span className={styles.infoValue}>{coupon.expirationDate}</span>
            </p>
          </div>
          <span className={coupon.isUsed ? styles.usedBadge : styles.availableBadge}>
            {coupon.isUsed ? "Usado" : "Disponível"}
          </span>
        </div>
      ))}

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
            <input className={styles.editInput} type="password" placeholder="Senha atual" value={passwordForm.currentPassword} onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })} />
            <input className={styles.editInput} type="password" placeholder="Nova senha" value={passwordForm.newPassword} onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })} />
            <p style={{ fontSize: "12px", color: "#5A4436", marginTop: "0" }}>Mínimo 8 caracteres, maiúsculas, minúsculas e especiais</p>
            <input className={styles.editInput} type="password" placeholder="Confirmar nova senha" value={passwordForm.confirmPassword} onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })} />
            {passwordError && <p style={{ color: "#c0240f", fontSize: "13px" }}>{passwordError}</p>}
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