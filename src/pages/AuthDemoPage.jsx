import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import ScrollReveal from "@/components/ui/scroll-reveal";
import { ArrowLeft, ArrowRight, Check, Info, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import PasswordInput from "@/components/ui/password-input";
import { getPasswordStrength } from "@/lib/password-strength";
import { formatBrazilianPhoneInput } from "@/lib/phone-mask";
import {
    loginFieldSchemas,
    loginSchema,
    registerFieldSchemas,
    registerSchema,
    registerStepSchemas,
} from "@/schemas/auth-schema";
import CityPicker from "@/components/public/city-picker";
import ProfessionalDashboardSkeleton from "@/components/professional/professional-dashboard-skeleton";
import MorphLoading from "@/components/ui/morph-loading";
import { appRequest } from "@/services/app-api";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { formatServicePriceInput, isServicePriceModeWithValue, parseServicePriceInput } from "@/lib/service-pricing";
import { LOGIN_PROGRESS, LOGIN_READY_DISPLAY_MS, getLoginSubmitLabel, shouldShowLoginSubmitArrow } from "@/lib/auth-login-progress";
const ProfessionalDashboardPage = lazy(() => import("@/pages/ProfessionalDashboardPage"));

const EMPTY_REGISTER = {
    fullName: "",
    publicName: "",
    email: "",
    whatsapp: "",
    presentation: "",
    cityId: "",
    password: "",
    passwordConfirmation: "",
};

const REGISTER_STEP_FIELDS = Object.freeze({
    1: Object.freeze(["fullName", "publicName"]),
    2: Object.freeze(["email", "whatsapp", "presentation", "cityId"]),
    3: Object.freeze(["password", "passwordConfirmation"]),
});
const ALL_REGISTER_FIELDS = Object.values(REGISTER_STEP_FIELDS).flat();
const LOGIN_FIELDS = Object.freeze(["email", "password"]);

const EMPTY_SERVICE = {
    title: "",
    categoryId: "",
    description: "",
    priceMode: "not_informed",
    priceValue: "",
    cityIds: [],
};

function getSchemaFieldErrors(result) {
    if (result.success) return {};

    return result.error.issues.reduce((errors, issue) => {
        const field = issue.path[0];
        if (typeof field === "string" && !errors[field]) errors[field] = issue.message;
        return errors;
    }, {});
}

function clearFieldErrors(current, fields) {
    const next = { ...current };
    fields.forEach((field) => delete next[field]);
    return next;
}

function hasField(current, field) {
    return Object.prototype.hasOwnProperty.call(current, field);
}

function getRegisterFieldMessage(fieldName, value, formValues) {
    const fieldSchema = registerFieldSchemas[fieldName];
    if (!fieldSchema) return "";

    const result = fieldSchema.safeParse(value);
    if (!result.success) return result.error.issues[0]?.message || "Confira este campo.";

    if (fieldName === "passwordConfirmation"
        && formValues.password.normalize("NFC") !== value.normalize("NFC")) {
        return "As senhas não coincidem.";
    }

    return "";
}

function getLoginFieldMessage(fieldName, value) {
    const fieldSchema = loginFieldSchemas[fieldName];
    if (!fieldSchema) return "";

    const result = fieldSchema.safeParse(value);
    return result.success ? "" : result.error.issues[0]?.message || "Confira este campo.";
}

export default function AuthDemoPage({ initialMode = "login" }) {
    const { user: currentUser, csrfToken, services, setServices, updateUser, establishSession, clearSession, logout: logoutSession, isLoading: authLoading } = useAuth();
    const toast = useToast();
    const setNotice = useCallback((nextNotice) => {
        if (!nextNotice) return;
        const title = nextNotice.title || "Aviso";
        const isFailure = /^(não foi possível|falha ao|erro ao)/i.test(title);
        const type = isFailure
            ? "error"
            : ["success", "error", "warning", "info"].includes(nextNotice.tone)
                ? nextNotice.tone
                : "info";
        toast[type](title, nextNotice.message || "");
    }, [toast]);
    const [mode, setMode] = useState(initialMode === "register" ? "register" : "login");
    const [registerStep, setRegisterStep] = useState(1);
    const [catalog, setCatalog] = useState({ categories: [] });
    const [registerForm, setRegisterForm] = useState(EMPTY_REGISTER);
    const [registerErrors, setRegisterErrors] = useState({});
    const [touchedRegisterFields, setTouchedRegisterFields] = useState({});
    const [registerCity, setRegisterCity] = useState(null);
    const [loginForm, setLoginForm] = useState({ email: "", password: "" });
    const [loginErrors, setLoginErrors] = useState({});
    const [touchedLoginFields, setTouchedLoginFields] = useState({});
    const [verificationCode, setVerificationCode] = useState("");
    const [verificationCodeInput, setVerificationCodeInput] = useState("");
    const [pendingEmail, setPendingEmail] = useState("");
    const [newService, setNewService] = useState(EMPTY_SERVICE);
    const [initialServiceForm, setInitialServiceForm] = useState(null);
    const [showServiceForm, setShowServiceForm] = useState(false);
    const [editingServiceId, setEditingServiceId] = useState(null);
    const [serviceFormError, setServiceFormError] = useState(null);
    const [pageLoading, setPageLoading] = useState(true);
    const [showReadyTransition, setShowReadyTransition] = useState(false);
    const [busy, setBusy] = useState(false);
    const [loginProgress, setLoginProgress] = useState(LOGIN_PROGRESS.IDLE);
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [profileForm, setProfileForm] = useState({
        fullName: "",
        publicName: "",
        whatsapp: "",
        presentation: "",
        cityId: "",
    });
    const [isEmailChangeOpen, setIsEmailChangeOpen] = useState(false);
    const [emailChangeForm, setEmailChangeForm] = useState({ currentPassword: "", newEmail: "" });
    const [pendingEmailChange, setPendingEmailChange] = useState(null);
    const [emailChangeCodeInput, setEmailChangeCodeInput] = useState("");

    const activeServices = useMemo(() => services.filter((service) => service.status === "published").length, [services]);
    const pausedServices = useMemo(() => services.filter((service) => service.status === "paused").length, [services]);
    const removedServices = useMemo(() => services.filter((service) => service.status === "removed").length, [services]);
    const passwordStrength = getPasswordStrength(registerForm.password);
    const passwordConfirmationMatches = registerForm.password.normalize("NFC") === registerForm.passwordConfirmation.normalize("NFC");
    const hasPasswordConfirmationMismatch = registerStep === 3
        && Boolean(registerForm.passwordConfirmation)
        && !passwordConfirmationMatches;
    const hasRegisterStepErrors = (REGISTER_STEP_FIELDS[registerStep] || [])
        .some((field) => Boolean(registerErrors[field]))
        || hasPasswordConfirmationMismatch;
    const hasLoginErrors = LOGIN_FIELDS.some((field) => Boolean(loginErrors[field]));
    const editingService = services.find((service) => service.id === editingServiceId) || null;
    const loadingPhase = showReadyTransition
        ? "ready"
        : pageLoading !== authLoading
            ? "almost"
            : "loading";
    const loadingCopy = loadingPhase === "ready"
        ? {
            title: "Pronto!",
            description: "Finalizamos as verificações. Vamos abrir o AgiPerto.",
        }
        : loadingPhase === "almost"
            ? authLoading
                ? {
                    title: "Quase lá...",
                    description: "A consulta do catálogo terminou. Estamos conferindo sua sessão.",
                }
                : {
                    title: "Quase lá...",
                    description: "Sua sessão já foi verificada. Estamos finalizando a consulta do catálogo.",
                }
            : {
                title: "Carregando...",
                description: "Estamos preparando os serviços e conferindo seu acesso.",
            };

    useEffect(() => {
        let active = true;

        async function initialize() {
            try {
                const data = await appRequest("public.catalog");
                if (active) {
                    setCatalog({
                        categories: Array.isArray(data?.categories) ? data.categories : [],
                    });
                    if (data?.categories?.[0]?.id) {
                        setNewService((current) => ({
                            ...current,
                            categoryId: current.categoryId || data.categories[0].id,
                        }));
                    }
                }
            } catch (error) {
                if (active) {
                    setNotice({
                        title: "Planilha ainda não conectada",
                        message: error.message || "Configure o Apps Script e as variáveis Preview para ativar o cadastro.",
                        tone: "warning",
                    });
                }
            } finally {
                if (active) setPageLoading(false);
            }
        }

        initialize();
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        if (pageLoading || authLoading) return undefined;

        const timeoutId = window.setTimeout(() => setShowReadyTransition(true), 0);
        return () => window.clearTimeout(timeoutId);
    }, [pageLoading, authLoading]);

    useEffect(() => {
        if (!showReadyTransition) return undefined;

        const timeoutId = window.setTimeout(() => setShowReadyTransition(false), 560);
        return () => window.clearTimeout(timeoutId);
    }, [showReadyTransition]);

    function updateRegisterField(event) {
        const { name } = event.target;
        const input = event.currentTarget;
        const rawValue = event.target.value;
        let value = rawValue;
        let caretPosition = null;

        if (name === "whatsapp") {
            const formatted = formatBrazilianPhoneInput(rawValue, input.selectionStart ?? rawValue.length);
            value = formatted.value;
            caretPosition = formatted.selectionStart;
        }

        const nextForm = { ...registerForm, [name]: value };
        setRegisterForm(nextForm);

        const affectedFields = name === "password" ? [name, "passwordConfirmation"] : [name];
        setRegisterErrors((current) => {
            const next = { ...current };

            affectedFields.forEach((field) => {
                const shouldValidate = touchedRegisterFields[field] || hasField(current, field);
                if (!shouldValidate) return;

                const message = getRegisterFieldMessage(field, nextForm[field], nextForm);
                if (message) next[field] = message;
                else delete next[field];
            });

            return next;
        });

        if (name === "whatsapp" && caretPosition !== null && value !== rawValue) {
            window.requestAnimationFrame(() => {
                if (document.activeElement === input) {
                    input.setSelectionRange(caretPosition, caretPosition);
                }
            });
        }

        setNotice(null);
    }

    function validateRegisterField(event) {
        const { name, value } = event.target;
        if (!registerFieldSchemas[name]) return;

        setTouchedRegisterFields((current) => ({ ...current, [name]: true }));
        const affectedFields = name === "password"
            && (touchedRegisterFields.passwordConfirmation || hasField(registerErrors, "passwordConfirmation"))
            ? [name, "passwordConfirmation"]
            : [name];

        setRegisterErrors((current) => {
            const next = { ...current };
            affectedFields.forEach((field) => {
                const message = getRegisterFieldMessage(field, field === name ? value : registerForm[field], registerForm);
                if (message) next[field] = message;
                else delete next[field];
            });
            return next;
        });
    }

    function updateLoginField(event) {
        const { name, value } = event.target;
        setLoginForm((current) => ({ ...current, [name]: value }));
        setLoginErrors((current) => {
            if (!touchedLoginFields[name] && !hasField(current, name)) return current;

            const next = { ...current };
            const message = getLoginFieldMessage(name, value);
            if (message) next[name] = message;
            else delete next[name];
            return next;
        });
        setNotice(null);
    }

    function validateLoginField(event) {
        const { name, value } = event.target;
        if (!loginFieldSchemas[name]) return;

        setTouchedLoginFields((current) => ({ ...current, [name]: true }));
        const message = getLoginFieldMessage(name, value);
        setLoginErrors((current) => {
            const next = { ...current };
            if (message) next[name] = message;
            else delete next[name];
            return next;
        });
    }

    function updateProfileField(eventOrValue) {
        const { name, value } = eventOrValue.target || eventOrValue;
        setProfileForm((current) => ({ ...current, [name]: value }));
        setNotice(null);
    }

    function switchMode(nextMode) {
        setMode(nextMode);
        setRegisterErrors({});
        setLoginErrors({});
        setTouchedRegisterFields({});
        setTouchedLoginFields({});
        setNotice(null);
        setVerificationCode("");
        if (nextMode === "register") {
            setRegisterStep(1);
            setRegisterForm((current) => ({ ...current, password: "", passwordConfirmation: "" }));
        } else {
            setLoginForm((current) => ({ ...current, password: "" }));
        }
    }

    function handleRegistrationStepSubmit(event) {
        event.preventDefault();

        const stepSchema = registerStepSchemas[registerStep];
        const fieldsInStep = REGISTER_STEP_FIELDS[registerStep] || [];
        setTouchedRegisterFields((current) => ({
            ...current,
            ...Object.fromEntries(fieldsInStep.map((field) => [field, true])),
        }));
        const validation = stepSchema.safeParse(registerForm);
        setRegisterErrors(getSchemaFieldErrors(validation));

        if (!validation.success) return;

        if (registerStep < 3) {
            setRegisterStep((current) => Math.min(current + 1, 3));
            setNotice(null);
            return;
        }

        submitRegistration(event);
    }

    function goToPreviousRegistrationStep() {
        setRegisterStep((current) => Math.max(current - 1, 1));
        setRegisterErrors({});
        setNotice(null);
    }

    async function submitRegistration(event) {
        event.preventDefault();

        const validation = registerSchema.safeParse(registerForm);
        if (!validation.success) {
            const fieldErrors = getSchemaFieldErrors(validation);
            setTouchedRegisterFields(Object.fromEntries(ALL_REGISTER_FIELDS.map((field) => [field, true])));
            setRegisterErrors(fieldErrors);

            const fieldSteps = {
                fullName: 1,
                publicName: 1,
                email: 2,
                whatsapp: 2,
                presentation: 2,
                cityId: 2,
                password: 3,
                passwordConfirmation: 3,
            };
            const firstInvalidStep = Object.keys(fieldErrors)
                .map((field) => fieldSteps[field] || 1)
                .sort((first, second) => first - second)[0];

            if (firstInvalidStep) setRegisterStep(firstInvalidStep);
            return;
        }

        const validated = validation.data;
        setRegisterErrors({});
        setBusy(true);
        setNotice(null);
        try {
            const result = await appRequest("auth.register", {
                fullName: validated.fullName,
                publicName: validated.publicName,
                email: validated.email,
                whatsapp: validated.whatsapp,
                presentation: validated.presentation,
                cityId: validated.cityId,
                password: validated.password,
            });
            setPendingEmail(validated.email);
            setVerificationCode(String(result.verificationCode || ""));
            setVerificationCodeInput("");
            setRegisterForm((current) => ({ ...current, password: "", passwordConfirmation: "" }));
            setMode("verify");
            setNotice({
                title: "Cadastro gravado na planilha",
                message: "A conta e o perfil foram registrados. Use o código demonstrativo abaixo para ativar o acesso.",
                tone: "success",
            });
        } catch (error) {
            setNotice({ title: "Não foi possível cadastrar", message: error.message, tone: "warning" });
        } finally {
            setBusy(false);
        }
    }

    async function submitVerification(event) {
        event.preventDefault();
        if (!/^\d{6}$/.test(verificationCodeInput)) {
            setNotice({ title: "Código inválido", message: "Digite os seis números do código demonstrativo.", tone: "warning" });
            return;
        }

        setBusy(true);
        setNotice(null);
        try {
            await appRequest("auth.verify", { email: pendingEmail, code: verificationCodeInput });
            setLoginForm({ email: pendingEmail, password: "" });
            setVerificationCode("");
            setVerificationCodeInput("");
            setMode("login");
            setNotice({
                title: "Cadastro confirmado",
                message: "Seu cadastro foi ativado na planilha. Entre com o e-mail e a senha que acabou de criar.",
                tone: "success",
            });
        } catch (error) {
            setNotice({ title: "Não foi possível confirmar", message: error.message, tone: "warning" });
        } finally {
            setBusy(false);
        }
    }

    async function submitLogin(event) {
        event.preventDefault();

        setTouchedLoginFields(Object.fromEntries(LOGIN_FIELDS.map((field) => [field, true])));
        const validation = loginSchema.safeParse(loginForm);
        if (!validation.success) {
            setLoginErrors(getSchemaFieldErrors(validation));
            return;
        }

        const validated = validation.data;
        setLoginErrors({});
        setBusy(true);
        setLoginProgress(LOGIN_PROGRESS.ENTERING);
        setNotice(null);
        try {
            const result = await appRequest("auth.login", {
                email: validated.email,
                password: validated.password,
            });

            setLoginProgress(LOGIN_PROGRESS.ALMOST);
            const mine = await appRequest("service.listMine", {}, result.csrfToken || "");

            setLoginProgress(LOGIN_PROGRESS.READY);
            establishSession({
                user: result.user,
                csrfToken: result.csrfToken || "",
                services: mine.services || [],
            });
            setLoginForm((current) => ({ ...current, password: "" }));
            setNotice({ title: "Acesso realizado com sucesso", message: "Bem-vindo ao painel profissional.", tone: "success" });

            await new Promise((resolve) => window.setTimeout(resolve, LOGIN_READY_DISPLAY_MS));
        } catch (error) {
            setNotice({ title: "Não foi possível entrar", message: error.message, tone: "warning" });
        } finally {
            setLoginProgress(LOGIN_PROGRESS.IDLE);
            setBusy(false);
        }
    }

    function startEditingProfile() {
        setProfileForm({
            fullName: currentUser?.fullName || "",
            publicName: currentUser?.publicName || "",
            whatsapp: currentUser?.whatsapp || "",
            presentation: currentUser?.presentation || "",
            cityId: currentUser?.cityId || "",
        });
        setIsEditingProfile(true);
        setNotice(null);
    }

    function cancelProfileEditing() {
        setProfileForm({
            fullName: currentUser?.fullName || "",
            publicName: currentUser?.publicName || "",
            whatsapp: currentUser?.whatsapp || "",
            presentation: currentUser?.presentation || "",
            cityId: currentUser?.cityId || "",
        });
        setIsEditingProfile(false);
        setNotice(null);
    }

    function updateProfilePhoto(photo) {
        updateUser({ ...currentUser, ...photo });
    }

    async function saveProfile(event) {
        event.preventDefault();
        setBusy(true);
        setNotice(null);
        try {
            const result = await appRequest(
                "profile.update",
                {
                    nome_completo: profileForm.fullName,
                    nome_publico: profileForm.publicName,
                    whatsapp: profileForm.whatsapp,
                    apresentacao: profileForm.presentation,
                    id_cidade_principal: profileForm.cityId,
                },
                csrfToken,
            );

            if (!result?.user || result.user.idUsuario !== currentUser?.idUsuario) {
                throw new Error("O servidor não confirmou a atualização do seu perfil.");
            }

            updateUser(result.user);
            setIsEditingProfile(false);
            setNotice({
                title: "Perfil atualizado",
                message: "Suas informações foram validadas e salvas na planilha.",
                tone: "success",
            });
        } catch (error) {
            setNotice({
                title: "Não foi possível atualizar o perfil",
                message: error.message || "Revise os dados e tente novamente.",
                tone: "warning",
            });
        } finally {
            setBusy(false);
        }
    }

    function openEmailChange() {
        setEmailChangeForm({ currentPassword: "", newEmail: pendingEmailChange?.email || "" });
        setEmailChangeCodeInput("");
        setIsEmailChangeOpen(true);
        setNotice(null);
    }

    function closeEmailChange() {
        setIsEmailChangeOpen(false);
        setEmailChangeForm({ currentPassword: "", newEmail: "" });
        setEmailChangeCodeInput("");
        setNotice(null);
    }

    function updateEmailChangeField(event) {
        const { name, value } = event.target;
        setEmailChangeForm((current) => ({ ...current, [name]: value }));
        setNotice(null);
    }

    async function requestEmailChange(event) {
        event.preventDefault();
        setBusy(true);
        setNotice(null);
        try {
            const result = await appRequest(
                "auth.email.change.start",
                {
                    currentPassword: emailChangeForm.currentPassword,
                    newEmail: emailChangeForm.newEmail,
                },
                csrfToken,
            );

            if (!result?.requested || !result.pendingEmail || !result.verificationCode) {
                throw new Error("O servidor não confirmou a criação do código.");
            }

            setPendingEmailChange({
                email: result.pendingEmail,
                verificationCode: String(result.verificationCode),
                expiresAt: result.expiresAt || "",
            });
            setEmailChangeCodeInput("");
            setEmailChangeForm((current) => ({ ...current, currentPassword: "" }));
            setNotice({
                title: "Código demonstrativo gerado",
                message: "O novo endereço ainda não foi gravado. Confirme o código abaixo para concluir a alteração. Nenhum e-mail é enviado neste protótipo.",
                tone: "info",
            });
        } catch (error) {
            setNotice({
                title: "Não foi possível solicitar a alteração",
                message: error.message || "Confira a senha atual e o novo endereço.",
                tone: "warning",
            });
        } finally {
            setBusy(false);
        }
    }

    async function confirmEmailChange(event) {
        event.preventDefault();
        if (!/^\d{6}$/.test(emailChangeCodeInput)) {
            setNotice({ title: "Código inválido", message: "Digite os seis números apresentados nesta demonstração.", tone: "warning" });
            return;
        }

        setBusy(true);
        setNotice(null);
        try {
            const result = await appRequest(
                "auth.email.change.confirm",
                {
                    code: emailChangeCodeInput,
                },
                csrfToken,
            );

            if (!result?.changed || !result.requiresLogin || !result.email) {
                throw new Error("O servidor não confirmou a alteração do e-mail.");
            }

            const confirmedEmail = result.email;
            clearSession();
            setLoginForm({ email: confirmedEmail, password: "" });
            setPendingEmailChange(null);
            setEmailChangeCodeInput("");
            setIsEmailChangeOpen(false);
            setMode("login");
            setNotice({
                title: "E-mail alterado com sucesso",
                message: "Todas as sessões anteriores foram encerradas por segurança. Entre novamente usando o novo e-mail e sua senha atual.",
                tone: "success",
            });
        } catch (error) {
            setNotice({
                title: "Não foi possível confirmar o novo e-mail",
                message: error.message || "O código não foi aceito. Confira o prazo e as tentativas restantes.",
                tone: "warning",
            });
        } finally {
            setBusy(false);
        }
    }

    function requestAnotherEmailCode() {
        setPendingEmailChange(null);
        setEmailChangeCodeInput("");
        setEmailChangeForm({ currentPassword: "", newEmail: "" });
        setNotice({
            title: "Nova solicitação",
            message: "Aguarde pelo menos 60 segundos desde a solicitação anterior antes de gerar outro código.",
            tone: "info",
        });
    }

    async function refreshServices() {
        setBusy(true);
        try {
            const result = await appRequest("service.listMine", {}, csrfToken);
            setServices(result.services || []);
            setNotice({ title: "Lista atualizada", message: "Os serviços foram recarregados da planilha.", tone: "success" });
        } catch (error) {
            setNotice({ title: "Não foi possível atualizar", message: error.message, tone: "warning" });
        } finally {
            setBusy(false);
        }
    }

    function cancelServiceForm() {
        setShowServiceForm(false);
        setEditingServiceId(null);
        setInitialServiceForm(null);
        setServiceFormError(null);
        setNewService({
            ...EMPTY_SERVICE,
            categoryId: catalog.categories[0]?.id || "",
            cityIds: currentUser?.city?.status === "active" && currentUser?.cityId ? [currentUser.cityId] : [],
        });
    }

    function toggleServiceForm() {
        if (showServiceForm) return;

        setEditingServiceId(null);
        const initialForm = {
            ...EMPTY_SERVICE,
            categoryId: catalog.categories[0]?.id || "",
            cityIds: currentUser?.city?.status === "active" && currentUser?.cityId ? [currentUser.cityId] : [],
        };
        setNewService(initialForm);
        setInitialServiceForm(initialForm);
        setServiceFormError(null);
        setShowServiceForm(true);
        setNotice(null);
    }

    function startEditingService(service) {
        const initialForm = {
            title: service.title,
            categoryId: service.categoryId || "",
            description: service.description,
            priceMode: service.priceMode || "not_informed",
            priceValue: formatServicePriceInput(service.priceCents),
            cityIds: Array.isArray(service.cityIds) ? service.cityIds.slice() : [],
        };
        setEditingServiceId(service.id);
        setNewService(initialForm);
        setInitialServiceForm(initialForm);
        setServiceFormError(null);
        setShowServiceForm(true);
        setNotice(null);
    }

    function updateServiceFormField(field, value) {
        setNewService((current) => {
            if (field === "priceMode" && !isServicePriceModeWithValue(value)) {
                return { ...current, priceMode: value, priceValue: "" };
            }
            return { ...current, [field]: value };
        });
        setServiceFormError(null);
    }

    function toggleServiceCity(cityId) {
        setNewService((current) => ({
            ...current,
            cityIds: current.cityIds.includes(cityId) ? current.cityIds.filter((id) => id !== cityId) : [...current.cityIds, cityId],
        }));
        setServiceFormError(null);
    }

    async function saveService(event) {
        event.preventDefault();
        if (!newService.cityIds.length) {
            setServiceFormError({
                title: "Selecione uma cidade",
                message: "Escolha ao menos um município atendido pelo serviço.",
            });
            return;
        }
        if (!newService.categoryId) {
            setServiceFormError({
                title: "Selecione uma categoria",
                message: "O catálogo ainda não oferece uma categoria ativa.",
            });
            return;
        }

        const priceMode = newService.priceMode || "not_informed";
        const parsedPrice = parseServicePriceInput(newService.priceValue);
        if (!parsedPrice.valid) {
            setServiceFormError({
                title: "Revise o preço",
                message: parsedPrice.message || "Informe um valor válido para o serviço.",
            });
            return;
        }
        if (isServicePriceModeWithValue(priceMode) && parsedPrice.cents === null) {
            setServiceFormError({
                title: "Informe o valor do serviço",
                message: "Esta modalidade precisa de um valor em reais.",
            });
            return;
        }

        const wasEditing = Boolean(editingServiceId);
        setBusy(true);
        setNotice(null);
        setServiceFormError(null);
        try {
            const payload = {
                categoryId: newService.categoryId,
                title: newService.title,
                description: newService.description,
                cityIds: newService.cityIds,
                priceMode,
                priceCents: isServicePriceModeWithValue(priceMode) ? parsedPrice.cents : null,
            };

            if (wasEditing) {
                const result = await appRequest(
                    "service.update",
                    { serviceId: editingServiceId, ...payload },
                    csrfToken,
                );
                const updatedService = result?.service;

                if (result?.updated === true && updatedService?.id === editingServiceId) {
                    setServices((current) => current.map((service) => (
                        service.id === updatedService.id ? updatedService : service
                    )));
                } else {
                    // Reconcile only when the mutation response does not satisfy its contract.
                    const latest = await appRequest("service.listMine", {}, csrfToken);
                    setServices(latest.services || []);
                }
            } else {
                await appRequest("service.create", payload, csrfToken);
                const latest = await appRequest("service.listMine", {}, csrfToken);
                setServices(latest.services || []);
            }

            cancelServiceForm();
            setNotice(wasEditing
                ? { title: "Serviço editado com sucesso", message: "As alterações foram confirmadas e salvas na planilha.", tone: "success" }
                : { title: "Serviço criado com sucesso", message: "O serviço foi cadastrado e já pode aparecer na vitrine pública.", tone: "success" });
        } catch (error) {
            const timedOut = error?.code === "UPSTREAM_TIMEOUT";
            const title = wasEditing
                ? (timedOut ? "Não foi possível confirmar a edição" : "Não foi possível editar o serviço")
                : (timedOut ? "Não foi possível confirmar o cadastro" : "Não foi possível criar o serviço");
            const message = timedOut
                ? "O servidor não respondeu a tempo. A alteração pode ter sido gravada; atualize a lista de serviços antes de tentar novamente."
                : error.message || "Ocorreu um erro ao salvar o serviço. Tente novamente.";
            setServiceFormError({ title, message });
            setNotice({ title, message, tone: "error" });
        } finally {
            setBusy(false);
        }
    }

    async function removeService(service) {
        const confirmed = window.confirm("Remover logicamente o serviço “" + service.title + "”? O registro será preservado no histórico e deixará de aparecer na vitrine.");
        if (!confirmed) return;

        setBusy(true);
        setNotice(null);
        try {
            await appRequest(
                "service.remove",
                {
                    serviceId: service.id,
                },
                csrfToken,
            );
            const latest = await appRequest("service.listMine", {}, csrfToken);
            setServices(latest.services || []);
            setNotice({
                title: "Serviço removido com sucesso",
                message: "O anúncio foi retirado da vitrine. Seu registro e histórico foram preservados.",
                tone: "success",
            });
        } catch (error) {
            setNotice({ title: "Não foi possível remover", message: error.message, tone: "warning" });
        } finally {
            setBusy(false);
        }
    }

    async function toggleService(service) {
        if (service.status !== "published" && service.status !== "paused") return;
        const nextStatus = service.status === "published" ? "paused" : "published";
        setBusy(true);
        setNotice(null);
        try {
            const result = await appRequest(
                "service.setStatus",
                {
                    serviceId: service.id,
                    status: nextStatus,
                },
                csrfToken,
            );
            const updatedService = result?.service;
            if (
                result?.updated === true
                && updatedService?.id === service.id
                && updatedService.status === nextStatus
            ) {
                setServices((current) => current.map((item) => (
                    item.id === updatedService.id ? updatedService : item
                )));
            } else {
                // Reconcile only when the mutation response does not satisfy its contract.
                const latest = await appRequest("service.listMine", {}, csrfToken);
                const confirmedService = (latest.services || []).find((item) => item.id === service.id);
                if (confirmedService?.status !== nextStatus) {
                    throw new Error("A lista atualizada não confirmou a mudança de situação do serviço.");
                }
                setServices(latest.services || []);
            }

            setNotice({
                title: nextStatus === "paused" ? "Serviço pausado com sucesso" : "Serviço publicado com sucesso",
                message: nextStatus === "paused"
                    ? "O serviço foi pausado e não será exibido na vitrine pública."
                    : "O serviço voltou a ficar disponível na vitrine pública.",
                tone: "success",
            });
        } catch (error) {
            setNotice({ title: "Não foi possível atualizar o serviço", message: error.message, tone: "error" });
        } finally {
            setBusy(false);
        }
    }

    async function logout() {
        setBusy(true);
        try {
            await logoutSession();
            setMode("login");
            setLoginForm({ email: "", password: "" });
            setNotice({ title: "Sessão encerrada", message: "A sessão foi revogada no armazenamento.", tone: "success" });
        } catch (error) {
            setNotice({ title: "Falha ao encerrar sessão", message: error.message, tone: "warning" });
        } finally {
            setBusy(false);
        }
    }

    if (pageLoading || authLoading || showReadyTransition) {
        return (
            <main className="auth-demo-page auth-loading-page" aria-busy={pageLoading || authLoading}>
                <section className="auth-loading-card" role="status" aria-live="polite" aria-atomic="true">
                    <div className="auth-loading-brand">
                        <img
                            className="auth-loading-brand-mark"
                            src="/Logo AgiPerto com Ícone de Localização-sm-fund-soz.png"
                            alt=""
                            width="48"
                            height="48"
                        />
                        <div className="auth-loading-brand-copy">
                            <span className="auth-loading-brand-name">AgiPerto</span>
                            <span className="auth-loading-brand-tagline">Agilidade que aproxima.</span>
                        </div>
                    </div>

                    <MorphLoading size="lg" className="auth-loading-morph" />

                    <div className="auth-loading-copy" key={loadingPhase}>
                        <h1>{loadingCopy.title}</h1>
                        <p>{loadingCopy.description}</p>
                    </div>

                    <div className="auth-loading-steps" aria-hidden="true">
                        <span className={`auth-loading-step ${authLoading ? "is-pending" : "is-complete"}`}>
                            {authLoading
                                ? <span className="auth-loading-step-pulse" />
                                : <Check size={13} aria-hidden="true" />}
                            Sessão
                        </span>
                        <span className={`auth-loading-step ${pageLoading ? "is-pending" : "is-complete"}`}>
                            {pageLoading
                                ? <span className="auth-loading-step-pulse" />
                                : <Check size={13} aria-hidden="true" />}
                            Catálogo
                        </span>
                    </div>
                </section>
            </main>
        );
    }

    if (currentUser && loginProgress !== LOGIN_PROGRESS.READY) {
        return (
            <Suspense fallback={<ProfessionalDashboardSkeleton />}>
                <ProfessionalDashboardPage
                    currentUser={currentUser}
                    csrfToken={csrfToken}
                    services={services}
                    setServices={setServices}
                    activeServices={activeServices}
                    pausedServices={pausedServices}
                    removedServices={removedServices}
                    busy={busy}
                    isEditingProfile={isEditingProfile}
                    cancelProfileEditing={cancelProfileEditing}
                    startEditingProfile={startEditingProfile}
                    updateProfilePhoto={updateProfilePhoto}
                    saveProfile={saveProfile}
                    profileForm={profileForm}
                    updateProfileField={updateProfileField}
                    catalog={catalog}
                    isEmailChangeOpen={isEmailChangeOpen}
                    openEmailChange={openEmailChange}
                    closeEmailChange={closeEmailChange}
                    requestEmailChange={requestEmailChange}
                    pendingEmailChange={pendingEmailChange}
                    emailChangeForm={emailChangeForm}
                    updateEmailChangeField={updateEmailChangeField}
                    confirmEmailChange={confirmEmailChange}
                    emailChangeCodeInput={emailChangeCodeInput}
                    setEmailChangeCodeInput={setEmailChangeCodeInput}
                    requestAnotherEmailCode={requestAnotherEmailCode}
                    toggleServiceForm={toggleServiceForm}
                    showServiceForm={showServiceForm}
                    cancelServiceForm={cancelServiceForm}
                    saveService={saveService}
                    serviceFormError={serviceFormError}
                    initialServiceForm={initialServiceForm}
                    editingServiceId={editingServiceId}
                    newService={newService}
                    editingService={editingService}
                    updateServiceFormField={updateServiceFormField}
                    toggleServiceCity={toggleServiceCity}
                    startEditingService={startEditingService}
                    toggleService={toggleService}
                    removeService={removeService}
                    refreshServices={refreshServices}
                    logout={logout}
                />
            </Suspense>
        );
    }

    const isRegister = mode === "register";
    const isVerify = mode === "verify";

    return (
        <main className="auth-demo-page">
            <div className="auth-demo-shell">
                <ScrollReveal as="a" className="auth-back-link" href="/" y={10} duration={0.38}>
                    <ArrowLeft size={16} aria-hidden="true" />
                    Voltar ao AgiPerto
                </ScrollReveal>

                <ScrollReveal as="div" className="auth-demo-grid" staggerChildren stagger={0.08}>
                    <section className="auth-demo-intro" aria-labelledby="auth-demo-heading">
                        <a className="brand auth-demo-brand" href="/" aria-label="AgiPerto — início">
                            <img className="brand-mark" src="/Logo AgiPerto com Ícone de Localização-sm-fund-soz.png" alt="" srcset="" />
                            <div className="brande-contect-txt">
                                <span className="brand-name">AgiPerto</span>
                                <span className="brand-txt">Agilidade que aproxima.</span>
                            </div>
                        </a>
                        <span className="auth-demo-eyebrow">Área do profissional</span>
                        <h1 id="auth-demo-heading">{isVerify ? "Confirme seu cadastro." : isRegister ? "Seu próximo passo começa aqui." : "Bom ter você de volta."}</h1>
                        <p>{isVerify ? "Ative sua conta demonstrativa para acessar a área profissional." : isRegister ? "Cadastre seu perfil e comece a apresentar seus serviços na plataforma." : "Entre na sua conta e gerencie o perfil e os serviços cadastrados."}</p>
                        <div className="auth-demo-benefit">
                            <ShieldCheck size={20} aria-hidden="true" />
                            <span>Projeto acadêmico com dados de demonstração.</span>
                        </div>
                    </section>

                    <section className="auth-demo-card" aria-label={isRegister ? "Cadastro profissional" : isVerify ? "Confirmação de e-mail" : "Login profissional"}>
                        <div className="auth-demo-card-heading">
                            <span className="auth-demo-icon">
                                <LockKeyhole size={20} aria-hidden="true" />
                            </span>
                            <div>
                                <h2>{isVerify ? "Confirmar cadastro" : isRegister ? "Criar conta profissional" : "Entrar na conta"}</h2>
                            </div>
                        </div>

                        {isRegister && (
                            <nav className="auth-register-progress" aria-label="Progresso do cadastro">
                                <div className="auth-register-progress-heading">
                                    <span>Etapa {registerStep} de 3</span>
                                    <strong>{registerStep === 1 ? "Seus dados" : registerStep === 2 ? "Contato e perfil" : "Segurança da conta"}</strong>
                                </div>
                                <ol className="auth-register-progress-list">
                                    {[
                                        { id: 1, label: "Seus dados" },
                                        { id: 2, label: "Contato e perfil" },
                                        { id: 3, label: "Segurança" },
                                    ].map((step) => (
                                        <li key={step.id} className={["auth-register-progress-step", registerStep === step.id ? "is-current" : "", registerStep > step.id ? "is-complete" : ""].filter(Boolean).join(" ")} aria-current={registerStep === step.id ? "step" : undefined}>
                                            <span className="auth-register-progress-number">{registerStep > step.id ? <Check size={14} aria-hidden="true" /> : step.id}</span>
                                            <span className="auth-register-progress-label">{step.label}</span>
                                        </li>
                                    ))}
                                </ol>
                            </nav>
                        )}

                        <div className="auth-demo-warning" role="note">
                            <Info size={17} aria-hidden="true" />
                            <p>
                                <strong>Protótipo acadêmico:</strong> use dados fictícios. O cadastro, o hash de senha, a sessão e os serviços são gravados na planilha do projeto. O código de confirmação é mostrado na tela; nenhum e-mail é enviado.
                            </p>
                        </div>

                        {isVerify ? (
                            <form className="auth-demo-form" onSubmit={submitVerification}>
                                <div className="demo-code-card">
                                    <span>Código demonstrativo de confirmação</span>
                                    <strong>{verificationCode || "------"}</strong>
                                    <small>Conta: {pendingEmail}. Válido por 10 minutos e até cinco tentativas.</small>
                                </div>
                                <label htmlFor="verification-code">Digite os seis números</label>
                                <Input id="verification-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={verificationCodeInput} onChange={(event) => setVerificationCodeInput(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" required />
                                <Button type="submit" className="auth-demo-submit" disabled={busy}>
                                    {busy ? "Confirmando..." : "Confirmar cadastro"} <ArrowRight size={17} aria-hidden="true" />
                                </Button>
                                <button className="auth-demo-text-button" type="button" onClick={() => switchMode("login")}>
                                    Voltar para entrar
                                </button>
                            </form>
                        ) : isRegister ? (
                            <form className="auth-demo-form auth-register-form" onSubmit={handleRegistrationStepSubmit} noValidate>
                                {registerStep === 1 && (
                                    <ScrollReveal as="div" className="auth-register-step" aria-labelledby="auth-register-step-one" start="top bottom">
                                        <div className="auth-register-step-heading">
                                            <span>ETAPA 1 · SEUS DADOS</span>
                                            <h3 id="auth-register-step-one">Como podemos chamar você?</h3>
                                            <p>Informe seu nome e como deseja aparecer para quem procura seus serviços.</p>
                                        </div>
                                        <div className="auth-demo-field">
                                            <label htmlFor="fullName">Nome completo</label>
                                            <Input id="fullName" name="fullName" autoComplete="name" placeholder="Ex.: Alex Silva" value={registerForm.fullName} onChange={updateRegisterField} onBlur={validateRegisterField} aria-invalid={Boolean(registerErrors.fullName)} aria-describedby={registerErrors.fullName ? "fullName-error" : undefined} minLength={2} maxLength={120} required />
                                            {registerErrors.fullName && <p id="fullName-error" className="auth-demo-field-error" role="alert">{registerErrors.fullName}</p>}
                                        </div>
                                        <div className="auth-demo-field">
                                            <label htmlFor="publicName">Nome público</label>
                                            <Input id="publicName" name="publicName" autoComplete="nickname" placeholder="Ex.: Alex Reformas" value={registerForm.publicName} onChange={updateRegisterField} onBlur={validateRegisterField} aria-invalid={Boolean(registerErrors.publicName)} aria-describedby={registerErrors.publicName ? "publicName-error" : undefined} minLength={2} maxLength={80} required />
                                            {registerErrors.publicName && <p id="publicName-error" className="auth-demo-field-error" role="alert">{registerErrors.publicName}</p>}
                                        </div>
                                    </ScrollReveal>
                                )}

                                {registerStep === 2 && (
                                    <ScrollReveal as="div" className="auth-register-step" aria-labelledby="auth-register-step-two" start="top bottom">
                                        <div className="auth-register-step-heading">
                                            <span>ETAPA 2 · CONTATO E PERFIL</span>
                                            <h3 id="auth-register-step-two">Como clientes podem encontrar você?</h3>
                                            <p>Adicione seus meios de contato e uma apresentação breve do seu trabalho.</p>
                                        </div>
                                        <div className="auth-demo-field">
                                            <label htmlFor="register-email">E-mail</label>
                                            <div className="auth-demo-input-wrap">
                                                <Mail size={17} aria-hidden="true" />
                                                <Input id="register-email" name="email" type="email" autoComplete="email" placeholder="voce@exemplo.invalid" value={registerForm.email} onChange={updateRegisterField} onBlur={validateRegisterField} aria-invalid={Boolean(registerErrors.email)} aria-describedby={registerErrors.email ? "register-email-error" : undefined} maxLength={254} required />
                                            </div>
                                            {registerErrors.email && <p id="register-email-error" className="auth-demo-field-error" role="alert">{registerErrors.email}</p>}
                                        </div>
                                        <div className="auth-demo-field">
                                            <label htmlFor="register-whatsapp">WhatsApp com DDD</label>
                                            <Input id="register-whatsapp" name="whatsapp" type="tel" autoComplete="tel" placeholder="Ex.: (33) 99999-9999" value={registerForm.whatsapp} onChange={updateRegisterField} onBlur={validateRegisterField} aria-invalid={Boolean(registerErrors.whatsapp)} aria-describedby={registerErrors.whatsapp ? "register-whatsapp-error" : undefined} maxLength={20} required />
                                            {registerErrors.whatsapp && <p id="register-whatsapp-error" className="auth-demo-field-error" role="alert">{registerErrors.whatsapp}</p>}
                                        </div>
                                        <div className="auth-demo-field">
                                            <label htmlFor="register-presentation">Apresentação profissional</label>
                                            <textarea id="register-presentation" name="presentation" className="demo-auth-textarea" rows={3} minLength={10} maxLength={500} placeholder="Conte um pouco sobre os serviços que você oferece." value={registerForm.presentation} onChange={updateRegisterField} onBlur={validateRegisterField} aria-invalid={Boolean(registerErrors.presentation)} aria-describedby={registerErrors.presentation ? "register-presentation-error" : undefined} required />
                                            {registerErrors.presentation && <p id="register-presentation-error" className="auth-demo-field-error" role="alert">{registerErrors.presentation}</p>}
                                        </div>
                                        <div className="auth-demo-field">
                                            <label htmlFor="register-city">Cidade principal</label>
                                            <CityPicker
                                                initialSelectedCity={registerCity}
                                                onSelect={(city) => {
                                                    const cityId = city?.id || "";
                                                    const message = getRegisterFieldMessage("cityId", cityId, { ...registerForm, cityId });
                                                    setRegisterCity(city);
                                                    setRegisterForm((current) => ({ ...current, cityId }));
                                                    setTouchedRegisterFields((current) => ({ ...current, cityId: true }));
                                                    setRegisterErrors((current) => ({
                                                        ...current,
                                                        cityId: message || undefined,
                                                    }));
                                                }}
                                                allowCep
                                                disabled={busy}
                                                ariaInvalid={Boolean(registerErrors.cityId)}
                                                ariaDescribedBy={registerErrors.cityId ? "register-city-error" : undefined}
                                                ariaLabel="Pesquisar cidade principal"
                                            />
                                            {registerErrors.cityId && <p id="register-city-error" className="auth-demo-field-error" role="alert">{registerErrors.cityId}</p>}
                                        </div>
                                    </ScrollReveal>
                                )}

                                {registerStep === 3 && (
                                    <ScrollReveal as="div" className="auth-register-step" aria-labelledby="auth-register-step-three" start="top bottom">
                                        <div className="auth-register-step-heading">
                                            <span>ETAPA 3 · SEGURANÇA DA CONTA</span>
                                            <h3 id="auth-register-step-three">Proteja seu acesso.</h3>
                                            <p>Crie uma senha forte para acessar sua área profissional.</p>
                                        </div>
                                        <div className="auth-demo-field">
                                            <label htmlFor="register-password">Senha</label>
                                            <PasswordInput id="register-password" name="password" autoComplete="new-password" placeholder="Crie uma senha fictícia" value={registerForm.password} onChange={updateRegisterField} onBlur={validateRegisterField} ariaInvalid={Boolean(registerErrors.password)} ariaDescribedBy={registerErrors.password ? "register-password-error" : undefined} required />
                                            {registerErrors.password && <p id="register-password-error" className="auth-demo-field-error" role="alert">{registerErrors.password}</p>}
                                            <div className="auth-demo-password-strength" data-strength={passwordStrength.level}>
                                                <div className="auth-demo-password-strength-heading">
                                                    <span id="register-password-strength-label">Força da senha</span>
                                                    <strong>{passwordStrength.label}</strong>
                                                </div>
                                                <div
                                                    className="auth-demo-password-strength-bars"
                                                    role="meter"
                                                    aria-labelledby="register-password-strength-label"
                                                    aria-valuemin={0}
                                                    aria-valuemax={4}
                                                    aria-valuenow={passwordStrength.level}
                                                    aria-valuetext={passwordStrength.label}
                                                >
                                                    {Array.from({ length: 4 }, (_, index) => (
                                                        <span key={index} className="auth-demo-password-strength-bar" aria-hidden="true" />
                                                    ))}
                                                </div>
                                                <p className="auth-demo-password-strength-note">Estimativa local baseada no comprimento e na variedade de caracteres.</p>
                                            </div>
                                        </div>
                                        <div className="auth-demo-field">
                                            <label htmlFor="passwordConfirmation">Confirmar senha</label>
                                            <PasswordInput id="passwordConfirmation" name="passwordConfirmation" autoComplete="new-password" placeholder="Repita a senha" value={registerForm.passwordConfirmation} onChange={updateRegisterField} onBlur={validateRegisterField} ariaInvalid={Boolean(registerErrors.passwordConfirmation)} ariaDescribedBy={registerErrors.passwordConfirmation ? "passwordConfirmation-error" : undefined} required />
                                            {registerErrors.passwordConfirmation && <p id="passwordConfirmation-error" className="auth-demo-field-error" role="alert">{registerErrors.passwordConfirmation}</p>}
                                            {registerForm.passwordConfirmation && (
                                                <p className={"auth-demo-password-match " + (passwordConfirmationMatches ? "is-match" : "is-mismatch")} role="status" aria-live="polite">
                                                    {passwordConfirmationMatches
                                                        ? <><Check size={14} aria-hidden="true" /> As senhas coincidem.</>
                                                        : "As senhas não coincidem."}
                                                </p>
                                            )}
                                        </div>
                                        <p className="auth-demo-hint">Use pelo menos 15 caracteres. A senha é processada com Argon2id no servidor. Nunca use sua senha pessoal neste protótipo.</p>
                                    </ScrollReveal>
                                )}

                                <div className={"auth-register-navigation" + (registerStep === 1 ? " is-first-step" : "")}>
                                    {registerStep > 1 && (
                                        <Button type="button" className="auth-register-back" onClick={goToPreviousRegistrationStep} disabled={busy}>
                                            <ArrowLeft size={16} aria-hidden="true" /> Voltar
                                        </Button>
                                    )}
                                    <Button type="submit" className="auth-demo-submit auth-register-continue" disabled={busy || hasRegisterStepErrors}>
                                        {registerStep === 3 ? (busy ? "Gravando cadastro..." : "Criar minha conta") : "Continuar"}
                                        <ArrowRight size={17} aria-hidden="true" />
                                    </Button>
                                </div>
                                <p className="auth-demo-switch">
                                    Já tem uma conta?{" "}
                                    <button className="auth-demo-text-button" type="button" onClick={() => switchMode("login")}>
                                        Entrar
                                    </button>
                                </p>
                            </form>
                        ) : (
                            <form className="auth-demo-form" onSubmit={submitLogin} noValidate>
                                <div className="auth-demo-field">
                                    <label htmlFor="login-email">E-mail</label>
                                    <div className="auth-demo-input-wrap">
                                        <Mail size={17} aria-hidden="true" />
                                        <Input id="login-email" name="email" type="email" autoComplete="username" placeholder="voce@exemplo.invalid" value={loginForm.email} onChange={updateLoginField} onBlur={validateLoginField} aria-invalid={Boolean(loginErrors.email)} aria-describedby={loginErrors.email ? "login-email-error" : undefined} maxLength={254} required />
                                    </div>
                                    {loginErrors.email && <p id="login-email-error" className="auth-demo-field-error" role="alert">{loginErrors.email}</p>}
                                </div>
                                <div className="auth-demo-field">
                                    <label htmlFor="login-password">Senha</label>
                                    <PasswordInput id="login-password" name="password" autoComplete="current-password" placeholder="Digite sua senha fictícia" value={loginForm.password} onChange={updateLoginField} onBlur={validateLoginField} ariaInvalid={Boolean(loginErrors.password)} ariaDescribedBy={loginErrors.password ? "login-password-error" : undefined} required />
                                    {loginErrors.password && <p id="login-password-error" className="auth-demo-field-error" role="alert">{loginErrors.password}</p>}
                                </div>
                                <Button type="submit" className="auth-demo-submit" disabled={busy || hasLoginErrors}>
                                    <span aria-live="polite" aria-atomic="true">{getLoginSubmitLabel(loginProgress)}</span>
                                    {shouldShowLoginSubmitArrow(loginProgress) && <ArrowRight size={17} aria-hidden="true" />}
                                </Button>
                                <p className="auth-demo-switch">
                                    Ainda não tem conta?{" "}
                                    <button className="auth-demo-text-button" type="button" onClick={() => switchMode("register")}>
                                        Criar conta
                                    </button>
                                </p>
                            </form>
                        )}

                        <div className="auth-demo-footer">
                            <span>AgiPerto</span>
                            <span>Protótipo acadêmico · Google Sheets</span>
                        </div>
                    </section>
                </ScrollReveal>
            </div>
        </main>
    );
}
