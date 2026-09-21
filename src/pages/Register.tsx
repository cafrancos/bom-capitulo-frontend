import { useState } from "react";
import { createPortal } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import { createCustomer } from '../services/customerService';
import { createPhone } from '../services/phoneService';
import { createAddress } from '../services/addressService';
import { createCreditCard } from '../services/creditCardService';
import styles from '../styles/register.module.css';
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
  const navigate = useNavigate();

  function handleSameAddress(checked: boolean) {
    setSameAsResidential(checked);
    if (checked) {
      setDeliveryAddress({
        ...residentialAddress,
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

    // RN0026 - validação de campos obrigatórios
    if (!personal.gender || !personal.name || !personal.birthDate || !personal.cpf || !personal.email) {
      setError("Preencha todos os dados pessoais obrigatórios.");
      return;
    }

    // Converte DD/MM/AAAA para AAAA-MM-DD
    const [day, month, year] = personal.birthDate.split('/');
    const birthDateFormatted = `${year}-${month}-${day}`;

    // Validação de idade mínima (18 anos)
    const birthDate = new Date(birthDateFormatted);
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

    // RN0021/RN0023 - endereço residencial obrigatório
    if (!residentialAddress.residenceType || !residentialAddress.streetType || !residentialAddress.street ||
        !residentialAddress.number || !residentialAddress.neighborhood || !residentialAddress.zipCode ||
        !residentialAddress.city || !residentialAddress.state || !residentialAddress.country) {
      setError("Preencha todos os campos obrigatórios do endereço residencial.");
      return;
    }

    // Valida estado residencial (2 caracteres)
    if (residentialAddress.state.trim().length !== 2) {
      setError("Estado do endereço residencial deve ter 2 caracteres. Ex: SP, RJ, MG");
      return;
    }

    // Valida CEP residencial
    const cleanZipRes = residentialAddress.zipCode.replace(/\D/g, '');
    if (cleanZipRes.length < 8) {
      setError("CEP do endereço residencial inválido.");
      return;
    }

    // RN0022 - endereço de entrega obrigatório
    if (!sameAsResidential) {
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

      // 3 — Cadastra o endereço residencial (RN0021)
      await createAddress(customer.id, {
        ...residentialAddress,
        zipCode: residentialAddress.zipCode.replace(/\D/g, ''),
      });

      // 4 — Cadastra o endereço de entrega (RN0022)
      if (!sameAsResidential) {
        await createAddress(customer.id, {
          ...deliveryAddress,
          zipCode: deliveryAddress.zipCode.replace(/\D/g, ''),
        });
      } else {
        await createAddress(customer.id, {
          ...residentialAddress,
          identifierName: 'Entrega',
          zipCode: residentialAddress.zipCode.replace(/\D/g, ''),
        });
      }

      // 5 — Cadastra o cartão (se informado) (RF0027)
      if (addCard && creditCard.cardNumber) {
        await createCreditCard(customer.id, creditCard);
      }

      setClientCode(`CLI-${customer.id}`);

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

        <input
          className={styles.formInput}
          placeholder="Nome completo"
          value={personal.name}
          onChange={(e) => setPersonal({ ...personal, name: e.target.value })}
        />

        <IMaskInput
          mask="00/00/0000"
          className={styles.formInput}
          placeholder="Data de nascimento (DD/MM/AAAA)"
          value={personal.birthDate}
          onAccept={(value: string) => setPersonal({ ...personal, birthDate: value })}
        />

        <IMaskInput
          mask="000.000.000-00"
          className={styles.formInput}
          placeholder="CPF"
          value={personal.cpf}
          onAccept={(value: string) => setPersonal({ ...personal, cpf: value })}
        />

        <input
          className={`${styles.formInput} ${styles.formGridFull}`}
          type="email"
          placeholder="E-mail"
          value={personal.email}
          onChange={(e) => setPersonal({ ...personal, email: e.target.value })}
        />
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

        <IMaskInput
          mask="00"
          className={styles.formInput}
          placeholder="DDD"
          value={phone.areaCode}
          onAccept={(value: string) => setPhone({ ...phone, areaCode: value })}
        />

        <IMaskInput
          mask="00000-0000"
          className={styles.formInput}
          placeholder="Número"
          value={phone.number}
          onAccept={(value: string) => setPhone({ ...phone, number: value })}
        />
      </div>

      {/* SENHA */}
      <h4 className={styles.sectionTitle}>Senha</h4>
      <p className={styles.passwordHint}>Mínimo 8 caracteres, maiúsculas, minúsculas e especiais</p>
      <div className={styles.formGrid}>
        <div style={{ position: 'relative' }}>
          <input
            className={styles.formInput}
            type={showPassword ? 'text' : 'password'}
            placeholder="Insira sua senha"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            {showPassword ? '🙈' : '👁️'}
          </button>
        </div>

        <div style={{ position: 'relative' }}>
          <input
            className={styles.formInput}
            type={showConfirmPassword ? 'text' : 'password'}
            placeholder="Confirmar senha"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            {showConfirmPassword ? '🙈' : '👁️'}
          </button>
        </div>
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

        <IMaskInput
          mask="00000-000"
          className={styles.formInput}
          placeholder="CEP"
          value={residentialAddress.zipCode}
          onAccept={(value: string) => setResidentialAddress({ ...residentialAddress, zipCode: value })}
        />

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

          <IMaskInput
            mask="00000-000"
            className={styles.formInput}
            placeholder="CEP"
            value={deliveryAddress.zipCode}
            onAccept={(value: string) => setDeliveryAddress({ ...deliveryAddress, zipCode: value })}
          />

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
      <div style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
      }}>
        <div style={{
          backgroundColor: '#ffffff',
          borderRadius: '12px',
          padding: '40px 36px',
          textAlign: 'center',
          maxWidth: '420px',
          width: '90%',
          boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
        }}>
          
          <h3 style={{ fontSize: '20px', fontWeight: 'bold', color: '#1B4965', marginBottom: '8px' }}>
            Cadastro realizado com sucesso!
          </h3>
          <p style={{ fontSize: '13px', color: '#666', marginBottom: '16px' }}>
            Guarde seu código de cliente:
          </p>
          <div style={{
            backgroundColor: '#eef4ff',
            border: '2px solid #1B4965',
            borderRadius: '8px',
            padding: '16px',
            fontSize: '28px',
            fontWeight: 'bold',
            color: '#1B4965',
            letterSpacing: '3px',
            marginBottom: '12px',
          }}>
            {clientCode}
          </div>
          <p style={{ fontSize: '12px', color: '#999', marginBottom: '28px' }}>
            Use este código para identificar sua conta.
          </p>
          <button
            style={{
              backgroundColor: '#1B4965',
              color: '#F5EFE0',
              border: 'none',
              borderRadius: '8px',
              padding: '12px 48px',
              fontSize: '16px',
              fontWeight: 'bold',
              cursor: 'pointer',
            }}
            onClick={() => navigate('/')}
          >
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
