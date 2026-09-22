import { useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { createCustomer } from '../services/customerService';
import { createPhone } from '../services/phoneService';
import { createAddress } from '../services/addressService';
import { createCreditCard } from '../services/creditCardService';
import styles from '../styles/Register.module.css';
import { IMaskInput } from 'react-imask';

function Register() {

  // cartão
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
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // endereço de cobrança (RN0021)
  const [billingAddress, setBillingAddress] = useState({
    identifierName: "Cobrança",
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

  // endereço de entrega (RN0022)
  const [sameAsBilling, setSameAsBilling] = useState(false);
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
  const [attempted, setAttempted] = useState(false);
  const navigate = useNavigate();

  function handleSameAddress(checked: boolean) {
    setSameAsBilling(checked);
    if (checked) {
      setDeliveryAddress({
        ...billingAddress,
        identifierName: "Entrega",
      });
    }
  }

  // validação de senha forte (RNF0031)
  function isStrongPassword(pwd: string): boolean {
    if (pwd.length < 8) return false;
    if (!/[A-Z]/.test(pwd)) return false;
    if (!/[a-z]/.test(pwd)) return false;
    if (!/[!@#$%^&*()_+\-=\[\]{};':"|,.<>\/?]/.test(pwd)) return false;
    return true;
  }

  async function handleRegister() {
    setAttempted(true);

    // RN0026 - validação de campos obrigatórios
    if (!personal.gender || !personal.name || !personal.birthDate || !personal.cpf || !personal.email) {
      setError("Preencha todos os dados pessoais obrigatórios.");
      return;
    }

    // Converte DD/MM/AAAA para AAAA-MM-DD
    const [day, month, year] = personal.birthDate.split('/');
    const birthDateFormatted = `${year}-${month}-${day}`;

    // Regra interna do sistema (não prevista no DRS) - idade mínima de 18 anos.
    // Usa os componentes numéricos (não a string) para criar a data em horário local,
    // evitando que new Date("AAAA-MM-DD") seja interpretado como UTC e "recue" um dia.
    const birthDate = new Date(Number(year), Number(month) - 1, Number(day));
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    const isUnderage = age < 18 || (age === 18 && monthDiff < 0) ||
      (age === 18 && monthDiff === 0 && today.getDate() < birthDate.getDate());

    if (isUnderage) {
      setError('É necessário ter pelo menos 18 anos para se cadastrar.');
      return;
    }

    // RN0026 - telefone obrigatório
    if (!phone.type || !phone.areaCode || !phone.number) {
      setError("Preencha todos os campos do telefone.");
      return;
    }

    // Remove caracteres da máscara para validar
    const cleanPhone = phone.number.replace(/\D/g, '');
    const cleanDDD = phone.areaCode.replace(/\D/g, '');
    const cleanCpf = personal.cpf.replace(/\D/g, '');

    if (cleanDDD.length < 2) {
      setError("DDD inválido. Digite apenas números.");
      return;
    }

    if (cleanPhone.length < 8) {
      setError("Número de telefone inválido. Digite apenas números.");
      return;
    }

    if (cleanCpf.length < 11) {
      setError("CPF inválido. Digite todos os 11 dígitos.");
      return;
    }

    // RNF0031 - senha forte
    if (!isStrongPassword(password)) {
      setError("A senha deve ter no mínimo 8 caracteres, letras maiúsculas e minúsculas, e caracteres especiais.");
      return;
    }

    // RNF0032 - confirmação de senha
    if (password !== confirmPassword) {
      setError("As senhas não coincidem.");
      return;
    }

    // RN0021/RN0023 - endereço de cobrança obrigatório
    if (!billingAddress.residenceType || !billingAddress.streetType || !billingAddress.street ||
        !billingAddress.number || !billingAddress.neighborhood || !billingAddress.zipCode ||
        !billingAddress.city || !billingAddress.state || !billingAddress.country) {
      setError("Preencha todos os campos obrigatórios do endereço de cobrança.");
      return;
    }

    // Valida estado do endereço de cobrança (2 caracteres)
    if (billingAddress.state.trim().length !== 2) {
      setError("Estado do endereço de cobrança deve ter 2 caracteres. Ex: SP, RJ, MG");
      return;
    }

    // Valida CEP do endereço de cobrança
    const cleanZipBilling = billingAddress.zipCode.replace(/\D/g, '');
    if (cleanZipBilling.length < 8) {
      setError("CEP do endereço de cobrança inválido.");
      return;
    }

    // RN0022 - endereço de entrega obrigatório
    if (!sameAsBilling) {
      if (!deliveryAddress.residenceType || !deliveryAddress.streetType || !deliveryAddress.street ||
          !deliveryAddress.number || !deliveryAddress.neighborhood || !deliveryAddress.zipCode ||
          !deliveryAddress.city || !deliveryAddress.state || !deliveryAddress.country) {
        setError("Preencha todos os campos obrigatórios do endereço de entrega.");
        return;
      }

      // Valida estado entrega (2 caracteres)
      if (deliveryAddress.state.trim().length !== 2) {
        setError("Estado do endereço de entrega deve ter 2 caracteres. Ex: SP, RJ, MG");
        return;
      }

      // Valida CEP entrega
      const cleanZipDel = deliveryAddress.zipCode.replace(/\D/g, '');
      if (cleanZipDel.length < 8) {
        setError("CEP do endereço de entrega inválido.");
        return;
      }
    }

    setError(null);

    try {
      // 1 — Cadastra o cliente (RF0021)
      const customer = await createCustomer({
        name: personal.name,
        email: personal.email,
        cpf: cleanCpf,
        gender: personal.gender,
        birthDate: birthDateFormatted,
        password,
        confirmPassword,
      });

      // 2 — Cadastra o telefone (RN0026)
      await createPhone(customer.id, {
        type: phone.type,
        areaCode: cleanDDD,
        number: cleanPhone,
      });

      // 3 — Cadastra o endereço de cobrança (RN0021)
      await createAddress(customer.id, {
        ...billingAddress,
        zipCode: billingAddress.zipCode.replace(/\D/g, ''),
      });

      // 4 — Cadastra o endereço de entrega (RN0022)
      if (!sameAsBilling) {
        await createAddress(customer.id, {
          ...deliveryAddress,
          zipCode: deliveryAddress.zipCode.replace(/\D/g, ''),
        });
      } else {
        await createAddress(customer.id, {
          ...billingAddress,
          identifierName: 'Entrega',
          zipCode: billingAddress.zipCode.replace(/\D/g, ''),
        });
      }

      // 5 — Cadastra o cartão (se informado) (RF0027)
      if (addCard && creditCard.cardNumber) {
        await createCreditCard(customer.id, creditCard);
      }

      setClientCode(`${customer.id}`);

    } catch (err: any) {
      const message = err.response?.data?.message;
      if (message === 'CPF já cadastrado') {
        setError('Este CPF já está cadastrado no sistema.');
      } else if (message === 'E-mail já cadastrado') {
        setError('Este e-mail já está cadastrado no sistema.');
      } else {
        setError('Erro ao cadastrar. Verifique os dados e tente novamente.');
      }
    }
  }

  return (
    <>
    <div className={styles.registerPage}>
      <h1 className={styles.registerTitle}>Cadastro de Cliente</h1>
      <p className={styles.registerSubtitle}>Preencha os dados abaixo para criar sua conta</p>

      {/* DADOS PESSOAIS */}
      <h4 className={styles.sectionTitle}>Dados Pessoais</h4>
      <div className={styles.formGrid}>
        <div>
          <select className={styles.formSelect} value={personal.gender} onChange={(e) => setPersonal({ ...personal, gender: e.target.value })}>
            <option value="">Selecione o gênero</option>
            <option value="Feminino">Feminino</option>
            <option value="Masculino">Masculino</option>
            <option value="PrefiroNaoInformar">Prefiro não informar</option>
          </select>
          {attempted && !personal.gender && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <input
            className={styles.formInput}
            placeholder="Nome completo"
            value={personal.name}
            onChange={(e) => setPersonal({ ...personal, name: e.target.value })}
          />
          {attempted && !personal.name && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <IMaskInput
            mask="00/00/0000"
            className={styles.formInput}
            placeholder="Data de nascimento (DD/MM/AAAA)"
            value={personal.birthDate}
            onAccept={(value: string) => setPersonal({ ...personal, birthDate: value })}
          />
          {attempted && !personal.birthDate && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <IMaskInput
            mask="000.000.000-00"
            className={styles.formInput}
            placeholder="CPF"
            value={personal.cpf}
            onAccept={(value: string) => setPersonal({ ...personal, cpf: value })}
          />
          {attempted && !personal.cpf && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div className={styles.formGridFull}>
          <input
            className={styles.formInput}
            type="email"
            placeholder="E-mail"
            value={personal.email}
            onChange={(e) => setPersonal({ ...personal, email: e.target.value })}
          />
          {attempted && !personal.email && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>
      </div>

      {/* TELEFONE */}
      <h4 className={styles.sectionTitle}>Telefone</h4>
      <div className={styles.formGrid}>
        <div>
          <select className={styles.formSelect} value={phone.type} onChange={(e) => setPhone({ ...phone, type: e.target.value })}>
            <option value="">Tipo</option>
            <option value="Celular">Celular</option>
            <option value="Residencial">Residencial</option>
            <option value="Comercial">Comercial</option>
          </select>
          {attempted && !phone.type && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <IMaskInput
            mask="00"
            className={styles.formInput}
            placeholder="DDD"
            value={phone.areaCode}
            onAccept={(value: string) => setPhone({ ...phone, areaCode: value })}
          />
          {attempted && !phone.areaCode && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <IMaskInput
            mask="00000-0000"
            className={styles.formInput}
            placeholder="Número"
            value={phone.number}
            onAccept={(value: string) => setPhone({ ...phone, number: value })}
          />
          {attempted && !phone.number && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>
      </div>

      {/* SENHA */}
      <h4 className={styles.sectionTitle}>Senha</h4>
      <p className={styles.passwordHint}>Mínimo 8 caracteres, maiúsculas, minúsculas e especiais</p>
      <div className={styles.formGrid}>
        <div>
          <div className={styles.passwordFieldWrapper}>
            <input
              className={styles.formInput}
              type={showPassword ? 'text' : 'password'}
              placeholder="Insira sua senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              className={styles.passwordToggleButton}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          </div>
          {attempted && !password && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <div className={styles.passwordFieldWrapper}>
            <input
              className={styles.formInput}
              type={showConfirmPassword ? 'text' : 'password'}
              placeholder="Confirmar senha"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
            <button
              type="button"
              className={styles.passwordToggleButton}
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? '🙈' : '👁️'}
            </button>
          </div>
          {attempted && !confirmPassword && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>
      </div>

      {/* ENDEREÇO DE COBRANÇA (RN0021) */}
      <h4 className={styles.sectionTitle}>Endereço de Cobrança</h4>
      <div className={styles.formGrid}>
        <div>
          <input className={styles.formInput} placeholder="Tipo de residência (ex: Casa, Apartamento)" value={billingAddress.residenceType} onChange={(e) => setBillingAddress({ ...billingAddress, residenceType: e.target.value })} />
          {attempted && !billingAddress.residenceType && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <select className={styles.formSelect} value={billingAddress.streetType} onChange={(e) => setBillingAddress({ ...billingAddress, streetType: e.target.value })}>
            <option value="">Tipo logradouro</option>
            <option value="Rua">Rua</option>
            <option value="Avenida">Avenida</option>
            <option value="Travessa">Travessa</option>
            <option value="Alameda">Alameda</option>
          </select>
          {attempted && !billingAddress.streetType && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div className={styles.formGridFull}>
          <input className={styles.formInput} placeholder="Logradouro" value={billingAddress.street} onChange={(e) => setBillingAddress({ ...billingAddress, street: e.target.value })} />
          {attempted && !billingAddress.street && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <input className={styles.formInput} placeholder="Número" value={billingAddress.number} onChange={(e) => setBillingAddress({ ...billingAddress, number: e.target.value })} />
          {attempted && !billingAddress.number && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <input className={styles.formInput} placeholder="Complemento (opcional)" value={billingAddress.complement} onChange={(e) => setBillingAddress({ ...billingAddress, complement: e.target.value })} />

        <div>
          <input className={styles.formInput} placeholder="Bairro" value={billingAddress.neighborhood} onChange={(e) => setBillingAddress({ ...billingAddress, neighborhood: e.target.value })} />
          {attempted && !billingAddress.neighborhood && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <IMaskInput
            mask="00000-000"
            className={styles.formInput}
            placeholder="CEP"
            value={billingAddress.zipCode}
            onAccept={(value: string) => setBillingAddress({ ...billingAddress, zipCode: value })}
          />
          {attempted && !billingAddress.zipCode && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <input className={styles.formInput} placeholder="Cidade" value={billingAddress.city} onChange={(e) => setBillingAddress({ ...billingAddress, city: e.target.value })} />
          {attempted && !billingAddress.city && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <input className={styles.formInput} placeholder="Estado" value={billingAddress.state} onChange={(e) => setBillingAddress({ ...billingAddress, state: e.target.value })} />
          {attempted && !billingAddress.state && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <div>
          <input className={styles.formInput} placeholder="País" value={billingAddress.country} onChange={(e) => setBillingAddress({ ...billingAddress, country: e.target.value })} />
          {attempted && !billingAddress.country && <p className={styles.fieldError}>Campo obrigatório</p>}
        </div>

        <input className={`${styles.formInput} ${styles.formGridFull}`} placeholder="Observações (opcional)" value={billingAddress.notes} onChange={(e) => setBillingAddress({ ...billingAddress, notes: e.target.value })} />
      </div>

      {/* ENDEREÇO DE ENTREGA (RN0022) */}
      <h4 className={styles.sectionTitle}>Endereço de Entrega</h4>
      <label className={styles.checkboxLabel}>
        <input type="checkbox" checked={sameAsBilling} onChange={(e) => handleSameAddress(e.target.checked)} />
        Usar o mesmo endereço de cobrança para entrega
      </label>

      {!sameAsBilling && (
        <div className={styles.formGrid}>
          <div>
            <input className={styles.formInput} placeholder="Tipo de residência (ex: Casa, Apartamento)" value={deliveryAddress.residenceType} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, residenceType: e.target.value })} />
            {attempted && !deliveryAddress.residenceType && <p className={styles.fieldError}>Campo obrigatório</p>}
          </div>

          <div>
            <select className={styles.formSelect} value={deliveryAddress.streetType} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, streetType: e.target.value })}>
              <option value="">Tipo logradouro</option>
              <option value="Rua">Rua</option>
              <option value="Avenida">Avenida</option>
              <option value="Travessa">Travessa</option>
              <option value="Alameda">Alameda</option>
            </select>
            {attempted && !deliveryAddress.streetType && <p className={styles.fieldError}>Campo obrigatório</p>}
          </div>

          <div className={styles.formGridFull}>
            <input className={styles.formInput} placeholder="Logradouro" value={deliveryAddress.street} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, street: e.target.value })} />
            {attempted && !deliveryAddress.street && <p className={styles.fieldError}>Campo obrigatório</p>}
          </div>

          <div>
            <input className={styles.formInput} placeholder="Número" value={deliveryAddress.number} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, number: e.target.value })} />
            {attempted && !deliveryAddress.number && <p className={styles.fieldError}>Campo obrigatório</p>}
          </div>

          <input className={styles.formInput} placeholder="Complemento (opcional)" value={deliveryAddress.complement} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, complement: e.target.value })} />

          <div>
            <input className={styles.formInput} placeholder="Bairro" value={deliveryAddress.neighborhood} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, neighborhood: e.target.value })} />
            {attempted && !deliveryAddress.neighborhood && <p className={styles.fieldError}>Campo obrigatório</p>}
          </div>

          <div>
            <IMaskInput
              mask="00000-000"
              className={styles.formInput}
              placeholder="CEP"
              value={deliveryAddress.zipCode}
              onAccept={(value: string) => setDeliveryAddress({ ...deliveryAddress, zipCode: value })}
            />
            {attempted && !deliveryAddress.zipCode && <p className={styles.fieldError}>Campo obrigatório</p>}
          </div>

          <div>
            <input className={styles.formInput} placeholder="Cidade" value={deliveryAddress.city} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, city: e.target.value })} />
            {attempted && !deliveryAddress.city && <p className={styles.fieldError}>Campo obrigatório</p>}
          </div>

          <div>
            <input className={styles.formInput} placeholder="Estado" value={deliveryAddress.state} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, state: e.target.value })} />
            {attempted && !deliveryAddress.state && <p className={styles.fieldError}>Campo obrigatório</p>}
          </div>

          <div>
            <input className={styles.formInput} placeholder="País" value={deliveryAddress.country} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, country: e.target.value })} />
            {attempted && !deliveryAddress.country && <p className={styles.fieldError}>Campo obrigatório</p>}
          </div>

          <input className={`${styles.formInput} ${styles.formGridFull}`} placeholder="Observações (opcional)" value={deliveryAddress.notes} onChange={(e) => setDeliveryAddress({ ...deliveryAddress, notes: e.target.value })} />
        </div>
      )}

      {/* ERROS */}
      {error && <p className={styles.errorMessage}>{error}</p>}

      {/* CARTÃO DE CRÉDITO */}
      <h4 className={styles.sectionTitle}>Cartão de Crédito</h4>
      <label className={styles.checkboxLabel}>
        <input type="checkbox" checked={addCard} onChange={() => setAddCard(!addCard)} />
        Desejo cadastrar um cartão de crédito
      </label>

      {addCard && (
        <div className={styles.formGrid}>
          <IMaskInput
            mask="0000 0000 0000 0000"
            className={styles.formInput}
            placeholder="Número do cartão"
            value={creditCard.cardNumber}
            onAccept={(value: string) => setCreditCard({ ...creditCard, cardNumber: value.replace(/\s/g, '') })}
          />
          <input className={styles.formInput} placeholder="Nome impresso no cartão" value={creditCard.holderName} onChange={(e) => setCreditCard({ ...creditCard, holderName: e.target.value })} />
          <select className={styles.formSelect} value={creditCard.brand} onChange={(e) => setCreditCard({ ...creditCard, brand: e.target.value })}>
            <option value="">Selecione a bandeira</option>
            <option value="Visa">Visa</option>
            <option value="Mastercard">Mastercard</option>
            <option value="Elo">Elo</option>
            <option value="American Express">American Express</option>
          </select>
          <IMaskInput
            mask="00"
            className={styles.formInput}
            placeholder="Mês (ex: 12)"
            value={creditCard.expirationMonth}
            onAccept={(value: string) => setCreditCard({ ...creditCard, expirationMonth: value })}
          />
          <IMaskInput
            mask="0000"
            className={styles.formInput}
            placeholder="Ano (ex: 2027)"
            value={creditCard.expirationYear}
            onAccept={(value: string) => setCreditCard({ ...creditCard, expirationYear: value })}
          />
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

    {clientCode && createPortal(
      <div className={styles.modalOverlay}>
        <div className={styles.modalBox}>
          <div className={styles.modalIcon}>✅</div>
          <h3 className={styles.modalTitle}>Cadastro realizado com sucesso!</h3>
          <p className={styles.modalSubtitle}>Guarde seu código de cliente:</p>
          <div className={styles.modalCode}>{clientCode}</div>
          <p className={styles.modalHint}>Use este código para identificar sua conta.</p>
          <button className={styles.modalButton} onClick={() => navigate('/')}>
            OK — Ir para o Login
          </button>
        </div>
      </div>,
      document.body
    )}
    </>
  );
}

export default Register;
