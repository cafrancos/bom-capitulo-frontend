import { useState } from "react";
import { Link } from "react-router-dom";
import styles from "../styles/register.module.css";

function Register() {


  //cartão
  const [creditCard, setCreditCard] = useState({
    cardNumber: "", holderName: "", brand: "", expirationMonth: "", expirationYear: "", cvv: "",
  });
  const [addCard, setAddCard] = useState(false);

  // dados pessoais
  const [personal, setPersonal] = useState({
    gender: "",
    name: "",
    birthDate: "",
    cpf: "",
    email: "",
  });

  // telefone
  const [phone, setPhone] = useState({
    type: "",
    areaCode: "",
    number: "",
  });

  // senha
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // endereço residencial
  const [residentialAddress, setResidentialAddress] = useState({
    identifierName: "Residencial",
    residenceType: "",
    streetType: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
    country: "Brasil",
    zipCode: "",
    notes: "",
  });

  // endereço de entrega
  const [sameAsResidential, setSameAsResidential] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState({
    identifierName: "Entrega",
    residenceType: "",
    streetType: "",
    street: "",
    number: "",
    complement: "",
    neighborhood: "",
    city: "",
    state: "",
    country: "Brasil",
    zipCode: "",
    notes: "",
  });

  
  const [error, setError] = useState<string | null>(null);
  const [clientCode, setClientCode] = useState<string | null>(null);

  
  function handleSameAddress(checked: boolean) {
    setSameAsResidential(checked);
    if (checked) {
      setDeliveryAddress({
        ...residentialAddress,
        identifierName: "Entrega",
      });
    }
  }

  // validação de senha 
  function isStrongPassword(pwd: string): boolean {
    if (pwd.length < 8) return false;
    if (!/[A-Z]/.test(pwd)) return false;
    if (!/[a-z]/.test(pwd)) return false;
    if (!/[!@#$%^&*()_+\-=\[\]{};':"|,.<>\/?]/.test(pwd)) return false;
    return true;
  }

  function handleRegister() {
    // validação de campos obrigatórios
    if (!personal.gender || !personal.name || !personal.birthDate || !personal.cpf || !personal.email) {
      setError("Preencha todos os dados pessoais obrigatórios.");
      return;
    }

    if (!phone.type || !phone.areaCode || !phone.number) {
      setError("Preencha todos os campos do telefone.");
      return;
    }

    // validação de senha forte 
    if (!isStrongPassword(password)) {
      setError("A senha deve ter no mínimo 8 caracteres, letras maiúsculas e minúsculas, e caracteres especiais.");
      return;
    }

    // confirmação de senha 
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    // validação do endereço residencial 
    if (!residentialAddress.residenceType || !residentialAddress.streetType || !residentialAddress.street ||
        !residentialAddress.number || !residentialAddress.neighborhood || !residentialAddress.zipCode ||
        !residentialAddress.city || !residentialAddress.state || !residentialAddress.country) {
      setError("Preencha todos os campos obrigatórios do endereço residencial.");
      return;
    }

    // validação do endereço de entrega 
    if (!sameAsResidential) {
      if (!deliveryAddress.residenceType || !deliveryAddress.streetType || !deliveryAddress.street ||
          !deliveryAddress.number || !deliveryAddress.neighborhood || !deliveryAddress.zipCode ||
          !deliveryAddress.city || !deliveryAddress.state || !deliveryAddress.country) {
        setError("Preencha todos os campos obrigatórios do endereço de entrega.");
        return;
      }
    }

    //  gera código do cliente
    setError(null);
    const code = "CLI-" + Date.now().toString().slice(-6);
    setClientCode(code);
  }

  return (
    <div className={styles.registerPage}>
      <h3 className={styles.registerTitle}>Cadastro de Cliente</h3>

      {/* DADOS PESSOAIS */}
      <h4 className={styles.sectionTitle}>Dados Pessoais</h4>
      <div className={styles.formGrid}>
        <select className={styles.formSelect} value={personal.gender} onChange={(e) => setPersonal({ ...personal, gender: e.target.value })}>
          <option value="">Selecione o gênero</option>
          <option value="Feminino">Feminino</option>
          <option value="Masculino">Masculino</option>
          <option value="NaoBinario">Não-binário</option>
          <option value="Agenero">Agênero</option>
          <option value="Bigenero">Bigênero</option>
          <option value="GeneroFluido">Gênero fluido</option>
          <option value="Transgenero">Transgênero</option>
          <option value="Outro">Outro</option>
          <option value="PrefiroNaoInformar">Prefiro não informar</option>
        </select>
        <input className={styles.formInput} placeholder="Nome completo" value={personal.name} onChange={(e) => setPersonal({ ...personal, name: e.target.value })} />
        <input className={styles.formInput} type="date" placeholder="Data de nascimento" value={personal.birthDate} onChange={(e) => setPersonal({ ...personal, birthDate: e.target.value })} />
        <input className={styles.formInput} placeholder="CPF" value={personal.cpf} onChange={(e) => setPersonal({ ...personal, cpf: e.target.value })} />
        <input className={`${styles.formInput} ${styles.formGridFull}`} type="email" placeholder="E-mail" value={personal.email} onChange={(e) => setPersonal({ ...personal, email: e.target.value })} />
      </div>

      {/* TELEFONE */}
      <h4 className={styles.sectionTitle}>Telefone</h4>
      <div className={styles.formGrid}>
        <select className={styles.formSelect} value={phone.type} onChange={(e) => setPhone({ ...phone, type: e.target.value })}>
          <option value="">Tipo</option>
          <option value="Celular">Celular</option>
          <option value="Residencial">Residencial</option>
          <option value="Comercial">Comercial</option>
        </select>
        <input className={styles.formInput} placeholder="DDD" value={phone.areaCode} onChange={(e) => setPhone({ ...phone, areaCode: e.target.value })} />
        <input className={styles.formInput} placeholder="Número" value={phone.number} onChange={(e) => setPhone({ ...phone, number: e.target.value })} />
      </div>

      {/* SENHA */}
      <h4 className={styles.sectionTitle}>Senha</h4>
      <p className={styles.passwordHint}>Mínimo 8 caracteres, maiúsculas, minúsculas e especiais</p>
      <div className={styles.formGrid}>
        <div>
          <input className={styles.formInput} type="password" placeholder="Insira sua saenha" value={password} onChange={(e) => setPassword(e.target.value)} />
    
        </div>
        <input className={styles.formInput} type="password" placeholder="Confirmar senha" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
      </div>

      {/* ENDEREÇO RESIDENCIAL */}
      <h4 className={styles.sectionTitle}>Endereço Residencial</h4>
      <div className={styles.formGrid}>
        <select className={styles.formSelect} value={residentialAddress.residenceType} onChange={(e) => setResidentialAddress({ ...residentialAddress, residenceType: e.target.value })}>
          <option value="">Tipo de residência</option>
          <option value="Casa">Casa</option>
          <option value="Apartamento">Apartamento</option>
          <option value="Condomínio">Condomínio</option>
          <option value="Outro">Outro</option>
        </select>
        <select className={styles.formSelect} value={residentialAddress.streetType} onChange={(e) => setResidentialAddress({ ...residentialAddress, streetType: e.target.value })}>
          <option value="">Tipo logradouro</option>
          <option value="Rua">Rua</option>
          <option value="Avenida">Avenida</option>
          <option value="Travessa">Travessa</option>
          <option value="Alameda">Alameda</option>
        </select>
        <input className={`${styles.formInput} ${styles.formGridFull}`} placeholder="Logradouro" value={residentialAddress.street} onChange={(e) => setResidentialAddress({ ...residentialAddress, street: e.target.value })} />
        <input className={styles.formInput} placeholder="Número" value={residentialAddress.number} onChange={(e) => setResidentialAddress({ ...residentialAddress, number: e.target.value })} />
        <input className={styles.formInput} placeholder="Complemento (opcional)" value={residentialAddress.complement} onChange={(e) => setResidentialAddress({ ...residentialAddress, complement: e.target.value })} />
        <input className={styles.formInput} placeholder="Bairro" value={residentialAddress.neighborhood} onChange={(e) => setResidentialAddress({ ...residentialAddress, neighborhood: e.target.value })} />
        <input className={styles.formInput} placeholder="CEP" value={residentialAddress.zipCode} onChange={(e) => setResidentialAddress({ ...residentialAddress, zipCode: e.target.value })} />
        <input className={styles.formInput} placeholder="Cidade" value={residentialAddress.city} onChange={(e) => setResidentialAddress({ ...residentialAddress, city: e.target.value })} />
        <input className={styles.formInput} placeholder="Estado" value={residentialAddress.state} onChange={(e) => setResidentialAddress({ ...residentialAddress, state: e.target.value })} />
        <input className={styles.formInput} placeholder="País" value={residentialAddress.country} onChange={(e) => setResidentialAddress({ ...residentialAddress, country: e.target.value })} />
        <input className={`${styles.formInput} ${styles.formGridFull}`} placeholder="Observações (opcional)" value={residentialAddress.notes} onChange={(e) => setResidentialAddress({ ...residentialAddress, notes: e.target.value })} />
      </div>

      {/* ENDEREÇO DE ENTREGA */}
      <h4 className={styles.sectionTitle}>Endereço de Entrega</h4>
      <label className={styles.checkboxLabel}>
        <input type="checkbox" checked={sameAsResidential} onChange={(e) => handleSameAddress(e.target.checked)} />
        Usar o mesmo endereço residencial para entrega
      </label>

      {!sameAsResidential && (
        <div className={styles.formGrid}>
          <select className={styles.formSelect} value={deliveryAddress.residenceType} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, residenceType: e.target.value })}>
            <option value="">Tipo de residência</option>
            <option value="Casa">Casa</option>
            <option value="Apartamento">Apartamento</option>
            <option value="Condomínio">Condomínio</option>
            <option value="Outro">Outro</option>
          </select>
          <select className={styles.formSelect} value={deliveryAddress.streetType} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, streetType: e.target.value })}>
            <option value="">Tipo logradouro</option>
            <option value="Rua">Rua</option>
            <option value="Avenida">Avenida</option>
            <option value="Travessa">Travessa</option>
            <option value="Alameda">Alameda</option>
          </select>
          <input className={`${styles.formInput} ${styles.formGridFull}`} placeholder="Logradouro" value={deliveryAddress.street} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, street: e.target.value })} />
          <input className={styles.formInput} placeholder="Número" value={deliveryAddress.number} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, number: e.target.value })} />
          <input className={styles.formInput} placeholder="Complemento (opcional)" value={deliveryAddress.complement} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, complement: e.target.value })} />
          <input className={styles.formInput} placeholder="Bairro" value={deliveryAddress.neighborhood} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, neighborhood: e.target.value })} />
          <input className={styles.formInput} placeholder="CEP" value={deliveryAddress.zipCode} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, zipCode: e.target.value })} />
          <input className={styles.formInput} placeholder="Cidade" value={deliveryAddress.city} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, city: e.target.value })} />
          <input className={styles.formInput} placeholder="Estado" value={deliveryAddress.state} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, state: e.target.value })} />
          <input className={styles.formInput} placeholder="País" value={deliveryAddress.country} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, country: e.target.value })} />
          <input className={`${styles.formInput} ${styles.formGridFull}`} placeholder="Observações (opcional)" value={deliveryAddress.notes} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, notes: e.target.value })} />
        </div>
      )}

      {/* ERROS E AÇÕES */}
      {error && <p className={styles.errorMessage}>{error}</p>}

      {clientCode && (
        <div>
          <p className={styles.successMessage}>Cadastro realizado com sucesso!</p>
          <div className={styles.clientCode}>Seu código de cliente: {clientCode}</div>
        </div>
      )}

      <h4 className={styles.sectionTitle}>Cartão de Crédito</h4>
      <label className={styles.checkboxLabel}>
        <input type="checkbox" checked={addCard} onChange={() => setAddCard(!addCard)} />
        Desejo cadastrar um cartão de crédito
      </label>

      {addCard && (
        <div className={styles.formGrid}>
          <input className={styles.formInput} placeholder="Número do cartão" value={creditCard.cardNumber} onChange={(e) => setCreditCard({ ...creditCard, cardNumber: e.target.value })} />
          <input className={styles.formInput} placeholder="Nome impresso no cartão" value={creditCard.holderName} onChange={(e) => setCreditCard({ ...creditCard, holderName: e.target.value })} />
          <select className={styles.formSelect} value={creditCard.brand} onChange={(e) => setCreditCard({ ...creditCard, brand: e.target.value })}>
            <option value="">Selecione a bandeira</option>
            <option value="Visa">Visa</option>
            <option value="Mastercard">Mastercard</option>
            <option value="Elo">Elo</option>
            <option value="American Express">American Express</option>
          </select>
          <input className={styles.formInput} placeholder="Mês (ex: 12)" value={creditCard.expirationMonth} onChange={(e) => setCreditCard({ ...creditCard, expirationMonth: e.target.value })} />
          <input className={styles.formInput} placeholder="Ano (ex: 2027)" value={creditCard.expirationYear} onChange={(e) => setCreditCard({ ...creditCard, expirationYear: e.target.value })} />
          <input className={styles.formInput} type="password" placeholder="Código de segurança (CVV)" value={creditCard.cvv} onChange={(e) => setCreditCard({ ...creditCard, cvv: e.target.value })} />
        </div>
      )}

      {!clientCode && (
        <button className={styles.registerButton} onClick={handleRegister}>
          Cadastrar
        </button>
      )}

      <Link to="/" className={styles.backLink}>Voltar ao login</Link>
    </div>
  );
}

export default Register;