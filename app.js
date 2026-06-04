/**
 * JUSTISIS - Sistema Integral Core de Gestión de Estudio Jurídico
 * Arquitectura orientada a eventos, modular y persistencia local sincrónica.
 */

class JustIsisApp {
    constructor() {
        // Inicialización de colecciones de datos cargadas desde LocalStorage
        this.db = this.loadDatabase();
        this.currentUser = JSON.parse(localStorage.getItem('justisis_session')) || null;
        
        // Estado transaccional para operaciones CRUD
        this.activeModule = 'dashboard';
        this.editingId = null;

        // Mapeo estructurado para renderización de formularios dinámicos
        this.modulesConfig = this.defineModulesStructure();
        
        // Inicializar el núcleo de ejecución
        this.init();
    }

    /**
     * Carga base de datos inicial de LocalStorage o monta estructuras limpias por defecto
     */
    loadDatabase() {
        let localData = localStorage.getItem('justisis_db');
        if (!localData) {
            const defaultDb = {
                users: [
                    { id: "u_1", 
                        name: "Administrador Global", 
                        username: "admin", 
                        email: "admin@justisis.com", 
                        password: "superadmin", 
                        role: "Administrador" 
                    },

                    { id: "u_2", 
                        name: "Usuario Global", 
                        username: "usuario", 
                        email: "usuario@justisis.com", 
                        password: "usuario", 
                        role: "Abogado" 
                    },

                    { id: "u_3", 
                        name: "Joseph", 
                        username: "joseph", 
                        email: "joseph@justisis.com", 
                        password: "usuario", 
                        role: "Abogado" 
                    }

                    ],
                clients: [],
                cases: [],
                documents: [],
                hearings: [],
                diligences: [],
                resolutions: [],
                fees: []
            };
            localStorage.setItem('justisis_db', JSON.stringify(defaultDb));
            return defaultDb;
        }
        return JSON.parse(localData);
    }

    /**
     * Sincroniza el estado en memoria con LocalStorage (Respaldo automático integrado)
     */
    saveDatabase() {
        localStorage.setItem('justisis_db', JSON.stringify(this.db));
        this.updateDashboardStats();
        this.checkSystemAlerts();
    }

    init() {
        this.bindEvents();
        this.checkAuthStatus();
        this.checkSystemAlerts();
    }

    /**
     * Comprobación de estado de autenticación de usuario
     */
    checkAuthStatus() {
        const loginContainer = document.getElementById('login-container');
        const mainContainer = document.getElementById('main-container');

        if (this.currentUser) {
            loginContainer.classList.add('hidden');
            mainContainer.classList.remove('hidden');
            document.getElementById('user-display-name').textContent = this.currentUser.name;
            document.getElementById('user-display-role').textContent = this.currentUser.role;
            
            // Restricción de menú para no administradores
            if(this.currentUser.role !== 'Administrador') {
                document.getElementById('menu-users').classList.add('hidden');
            } else {
                document.getElementById('menu-users').classList.remove('hidden');
            }
            
            this.switchView('dashboard-section');
            this.updateDashboardStats();
        } else {
            loginContainer.classList.remove('hidden');
            mainContainer.classList.add('hidden');
        }
    }

    /**
     * Definición declarativa de las entidades de datos del sistema para automatización CRUD
     */
    defineModulesStructure() {
        return {
            user: {
                dbKey: 'users', container: 'user-cards-container', title: 'Usuario',
                fields: [
                    { name: 'name', label: 'Nombre Completo', type: 'text', required: true },
                    { name: 'username', label: 'Nombre de Usuario', type: 'text', required: true },
                    { name: 'email', label: 'Correo Electrónico', type: 'email', required: true },
                    { name: 'password', label: 'Contraseña', type: 'password', required: true },
                    { name: 'role', label: 'Rol de Sistema', type: 'select', options: ['Administrador', 'Asistente', 'Abogado'], required: true }
                ]
            },
            client: {
                dbKey: 'clients', container: 'client-cards-container', title: 'Cliente',
                fields: [
                    { name: 'dni', label: 'DNI / Documento Identidad', type: 'text', required: true },
                    { name: 'names', label: 'Nombres', type: 'text', required: true },
                    { name: 'subnames', label: 'Apellidos', type: 'text', required: true },
                    { name: 'gender', label: 'Género', type: 'select', options: ['Masculino', 'Femenino', 'Otros'], required: true },
                    { name: 'age', label: 'Edad', type: 'number', required: true },
                    { name: 'phone', label: 'Teléfono de Contacto', type: 'text', required: true },
                    { name: 'address', label: 'Dirección Comercial/Residencial', type: 'text', required: true }
                ]
            },
            case: {
                dbKey: 'cases', container: 'case-cards-container', title: 'Caso Legal',
                fields: [
                    { name: 'clientId', label: 'Asociar Cliente', type: 'relation', relationKey: 'clients', displayField: 'names', required: true },
                    { name: 'scenario', label: 'Escenario / Especialidad Jurídica', type: 'text', required: true },
                    { name: 'title', label: 'Nombre o Código del Caso', type: 'text', required: true },
                    { name: 'location', label: 'Sede Judicial / Ubicación', type: 'text', required: true },
                    { name: 'totalCost', label: 'Costo Total del Proceso (S/.)', type: 'number', required: true },
                    { name: 'stage', label: 'Etapa Procesal', type: 'select', options: ['Investigación', 'Preparación', 'Audiencia', 'Resolución', 'Archivado'], required: true }
                ]
            },
            document: {
                dbKey: 'documents', container: 'document-cards-container', title: 'Documento',
                fields: [
                    { name: 'caseId', label: 'Caso Asociado', type: 'relation', relationKey: 'cases', displayField: 'title', required: true },
                    { name: 'type', label: 'Tipo de Documento', type: 'text', placeholder: 'Demanda, Notificación, Escrito', required: true },
                    { name: 'stage', label: 'Etapa Correspondiente', type: 'select', options: ['Investigación', 'Preparación', 'Audiencia', 'Resolución', 'Archivado'], required: true },
                    { name: 'name', label: 'Nombre / Resumen Breve', type: 'text', required: true },
                    { name: 'issueDate', label: 'Fecha de Emisión', type: 'date', required: true },
                    { name: 'observations', label: 'Observaciones Folio', type: 'textarea', required: false }
                ]
            },
            hearing: {
                dbKey: 'hearings', container: 'hearing-cards-container', title: 'Audiencia',
                fields: [
                    { name: 'caseId', label: 'Caso Asociado', type: 'relation', relationKey: 'cases', displayField: 'title', required: true },
                    { name: 'reason', label: 'Motivo de la Audiencia', type: 'text', required: true },
                    { name: 'date', label: 'Fecha Programada', type: 'date', required: true },
                    { name: 'time', label: 'Hora Programada', type: 'time', required: true },
                    { name: 'place', label: 'Lugar / Enlace Virtual', type: 'text', required: true }
                ]
            },
            diligence: {
                dbKey: 'diligences', container: 'diligence-cards-container', title: 'Diligencia',
                fields: [
                    { name: 'caseId', label: 'Caso Asociado', type: 'relation', relationKey: 'cases', displayField: 'title', required: true },
                    { name: 'docName', label: 'Documento o Cargo Referencia', type: 'text', required: true },
                    { name: 'description', label: 'Diligencia a Realizar', type: 'textarea', required: true },
                    { name: 'date', label: 'Fecha Límite', type: 'date', required: true },
                    { name: 'time', label: 'Hora Asignada', type: 'time', required: true }
                ]
            },
            resolution: {
                dbKey: 'resolutions', container: 'resolution-cards-container', title: 'Resolución',
                fields: [
                    { name: 'caseId', label: 'Caso Asociado', type: 'relation', relationKey: 'cases', displayField: 'title', required: true },
                    { name: 'title', label: 'Título / Número de Resolución', type: 'text', required: true },
                    { name: 'date', label: 'Fecha de Notificación', type: 'date', required: true },
                    { name: 'time', label: 'Hora Notificación', type: 'time', required: true }
                ]
            },
            fee: {
                dbKey: 'fees', container: 'fee-cards-container', title: 'Honorario / Pago',
                fields: [
                    { name: 'caseId', label: 'Caso Vinculado', type: 'relation', relationKey: 'cases', displayField: 'title', required: true },
                    { name: 'concept', label: 'Concepto de Pago', type: 'text', required: true },
                    { name: 'type', label: 'Método / Tipo de Pago', type: 'select', options: ['Efectivo', 'Transferencia', 'Depósito', 'Yape', 'Plin'], required: true },
                    { name: 'date', label: 'Fecha de Operación', type: 'date', required: true },
                    { name: 'amount', label: 'Monto Cancelado (S/.)', type: 'number', required: true },
                    { name: 'observations', label: 'Notas / Referencia Operación', type: 'textarea', required: false }
                ]
            }
        };
    }

    /**
     * Mapeador y Manejador de Eventos Centralizado del Sistema (DOM Listener Engine)
     */
    bindEvents() {
        // Formulario de login
        document.getElementById('login-form').addEventListener('submit', (e) => this.handleLogin(e));
        document.getElementById('btn-logout').addEventListener('submit', () => this.handleLogout());
        document.getElementById('btn-logout').addEventListener('click', () => this.handleLogout());

        // Sidebar Colapsable e Interactividad SPA Vistas
        document.getElementById('toggle-sidebar').addEventListener('click', () => {
            document.getElementById('sidebar').classList.toggle('collapsed');
        });

        document.querySelectorAll('.menu-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                document.querySelectorAll('.menu-item').forEach(m => m.classList.remove('active'));
                item.classList.add('active');
                this.switchView(item.getAttribute('data-target'));
            });
        });

        // Eventos Generales Modales CRUD Formularios
        document.querySelectorAll('.btn-add').forEach(btn => {
            btn.addEventListener('click', () => this.openCrudModal(btn.getAttribute('data-module')));
        });
        document.getElementById('close-modal').addEventListener('click', () => this.closeModal('crud-modal'));
        document.getElementById('btn-cancel-modal').addEventListener('click', () => this.closeModal('crud-modal'));
        document.getElementById('modal-form').addEventListener('submit', (e) => this.handleFormSubmit(e));
        
        document.getElementById('close-detail-modal').addEventListener('click', () => this.closeModal('detail-modal'));

        // Buscador y filtros dinámicos reactivos
        document.querySelectorAll('.search-input, .filter-select, .sort-select').forEach(elem => {
            const eventType = elem.tagName === 'INPUT' ? 'input' : 'change';
            elem.addEventListener(eventType, () => {
                const module = elem.getAttribute('data-module');
                this.renderModuleCards(module);
            });
        });

        // Dropdown Alertas
        document.getElementById('notification-trigger').addEventListener('click', (e) => {
            e.stopPropagation();
            document.getElementById('notification-dropdown').classList.toggle('hidden');
        });
        document.addEventListener('click', () => {
            document.getElementById('notification-dropdown').classList.add('hidden');
        });

        // Copias de Respaldo E/S
        document.getElementById('btn-export').addEventListener('click', () => this.exportDataJSON());
        const fileInput = document.getElementById('import-file');
        document.getElementById('btn-import-trigger').addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => this.importDataJSON(e));
    }

    /**
     * Sistema de Autenticación
     */
    handleLogin(e) {
        e.preventDefault();
        const userIn = document.getElementById('login-username').value.trim();
        const passIn = document.getElementById('login-password').value.trim();

        const user = this.db.users.find(u => u.username === userIn && u.password === passIn);
        if (user) {
            this.currentUser = user;
            localStorage.setItem('justisis_session', JSON.stringify(user));
            this.showToast(`Bienvenido al sistema, ${user.name}`, 'success');
            this.checkAuthStatus();
            // Limpiar formulario
            document.getElementById('login-form').reset();
        } else {
            this.showToast('Credenciales incorrectas de acceso.', 'danger');
        }
    }

    handleLogout() {
        this.currentUser = null;
        localStorage.removeItem('justisis_session');
        this.showToast('Sesión finalizada correctamente.', 'info');
        this.checkAuthStatus();
    }

    /**
     * Conmutador SPA de vistas de Secciones de la UI
     */
    switchView(targetSectionId) {
        document.querySelectorAll('.app-section').forEach(sec => sec.classList.add('hidden'));
        const activeSec = document.getElementById(targetSectionId);
        if (activeSec) {
            activeSec.classList.remove('hidden');
            
            // Extraer identificador corto del modulo para re-renderizado analítico
            const moduleMap = {
                'users-section': 'user', 'clients-section': 'client', 'cases-section': 'case',
                'documents-section': 'document', 'hearings-section': 'hearing',
                'diligences-section': 'diligence', 'resolutions-section': 'resolution', 'fees-section': 'fee'
            };
            if(moduleMap[targetSectionId]) {
                this.renderModuleCards(moduleMap[targetSectionId]);
            }
        }
    }

    /**
     * Motor CRUD: Ensamblado e Inyección dinámica de campos de formulario estructurados
     */
    openCrudModal(module, id = null) {
        this.activeModule = module;
        this.editingId = id;
        const config = this.modulesConfig[module];
        const modalTitle = document.getElementById('modal-title');
        const fieldsContainer = document.getElementById('dynamic-form-fields');
        
        modalTitle.textContent = id ? `Editar ${config.title}` : `Registrar Nuevo ${config.title}`;
        fieldsContainer.innerHTML = '';

        // Obtener datos existentes en edición
        const existingData = id ? this.db[config.dbKey].find(item => item.id === id) : null;

        config.fields.forEach(field => {
            const formGroup = document.createElement('div');
            formGroup.className = 'form-group';
            
            const label = document.createElement('label');
            label.innerHTML = `${field.label} ${field.required ? '<b style="color:red">*</b>':''}`;
            formGroup.appendChild(label);

            let inputElement;

            if (field.type === 'select') {
                inputElement = document.createElement('select');
                field.options.forEach(opt => {
                    const option = document.createElement('option');
                    option.value = opt;
                    option.textContent = opt;
                    inputElement.appendChild(option);
                });
            } else if (field.type === 'textarea') {
                inputElement = document.createElement('textarea');
                inputElement.rows = 3;
            } else if (field.type === 'relation') {
                inputElement = document.createElement('select');
                const defaultOpt = document.createElement('option');
                defaultOpt.value = '';
                defaultOpt.textContent = `-- Seleccionar ${field.label} --`;
                inputElement.appendChild(defaultOpt);
                
                // Carga relacional cruzada de datos primarios
                this.db[field.relationKey].forEach(relItem => {
                    const option = document.createElement('option');
                    option.value = relItem.id;
                    // Mostrar descriptor legible descriptivo (DNI + Nombre o Título de caso)
                    option.textContent = relItem.dni ? `[DNI: ${relItem.dni}] ${relItem.names} ${relItem.subnames}` : relItem.title;
                    inputElement.appendChild(option);
                });
            } else {
                inputElement = document.createElement('input');
                inputElement.type = field.type;
                if(field.placeholder) inputElement.placeholder = field.placeholder;
            }

            inputElement.name = field.name;
            inputElement.id = `field-${field.name}`;
            inputElement.required = field.required;

            // Inyectar valor si estamos editando
            if (existingData && existingData[field.name] !== undefined) {
                inputElement.value = existingData[field.name];
            }

            formGroup.appendChild(inputElement);
            fieldsContainer.appendChild(formGroup);
        });

        document.getElementById('crud-modal').classList.remove('hidden');
    }

    closeModal(modalId) {
        document.getElementById(modalId).classList.add('hidden');
    }

    /**
     * Procesador Transaccional de Envío de Formularios (Guardar / Actualizar)
     */
    handleFormSubmit(e) {
        e.preventDefault();
        const module = this.activeModule;
        const config = this.modulesConfig[module];
        const formData = new FormData(e.target);
        const record = this.editingId ? this.db[config.dbKey].find(item => item.id === this.editingId) : {};

        // Validaciones Específicas de Reglas Jurídicas / Negocio
        if (module === 'client') {
            const inputDni = formData.get('dni').trim();
            const dniDuplicado = this.db.clients.some(c => c.dni === inputDni && c.id !== this.editingId);
            if(dniDuplicado) {
                this.showToast("Error de validación: El DNI ingresado ya existe en la firma.", "danger");
                return;
            }
        }

        // Mapear campos
        config.fields.forEach(field => {
            record[field.name] = formData.get(field.name);
        });

        if (!this.editingId) {
            // Creación ID único prefijado
            record.id = `${module.substring(0,2)}_${Date.now()}`;
            this.db[config.dbKey].push(record);
            this.showToast(`${config.title} registrado exitosamente.`, 'success');
        } else {
            this.showToast(`${config.title} actualizado correctamente.`, 'success');
        }

        this.saveDatabase();
        this.closeModal('crud-modal');
        this.renderModuleCards(module);
        document.getElementById('modal-form').reset();
    }

    /**
     * Eliminar Registro con Validación Cuidada
     */
    deleteRecord(module, id) {
        if (confirm(`¿Está completamente seguro de eliminar este registro de ${this.modulesConfig[module].title}?`)) {
            const config = this.modulesConfig[module];
            
            // Validación de cascada simple para integridad de bases de datos relacionales
            if(module === 'client' && this.db.cases.some(c => c.clientId === id)) {
                this.showToast("No se puede eliminar un cliente con casos legales activos asignados.", "danger");
                return;
            }

            this.db[config.dbKey] = this.db[config.dbKey].filter(item => item.id !== id);
            this.saveDatabase();
            this.showToast(`Registro eliminado satisfactoriamente.`, 'info');
            this.renderModuleCards(module);
        }
    }

    /**
     * Visualizador Avanzado Dinámico de Detalles Internos
     */
    viewDetail(module, id) {
        const config = this.modulesConfig[module];
        const item = this.db[config.dbKey].find(x => x.id === id);
        if(!item) return;

        document.getElementById('detail-modal-title').textContent = `Detalles Completos - ${config.title}`;
        let html = `<div class="detail-grid">`;

        config.fields.forEach(f => {
            let val = item[f.name] || 'Ninguno(a)';
            
            // Resolución visual estética para llaves relacionales primarias
            if(f.type === 'relation') {
                const target = this.db[f.relationKey].find(r => r.id === val);
                val = target ? (target.title || `${target.names} ${target.subnames}`) : 'No asociado';
            }

            const isFullWidth = f.type === 'textarea' ? 'detail-full' : '';
            html += `<div class="detail-item ${isFullWidth}"><label>${f.label}</label><p>${val}</p></div>`;
        });

        // Caso excepcional avanzado: Si inspeccionamos un Caso Legal, renderizar barra de estados financiera integrada
        if(module === 'case') {
            const fin = this.calculateCaseFinances(id);
            html += `
                <div class="detail-item detail-full" style="margin-top:15px; border-top: 2px solid var(--border-color); padding-top:10px;">
                    <label>Estado Financiero del Caso Legal</label>
                    <p><b>Costo Total Pactado:</b> S/. ${parseFloat(item.totalCost).toFixed(2)}</p>
                    <p><b>Total Abonado a la Fecha:</b> S/. ${fin.paid.toFixed(2)}</p>
                    <p style="color:${fin.pending > 0 ? 'var(--danger)' : 'var(--success)'}"><b>Saldo de Deuda Pendiente:</b> S/. ${fin.pending.toFixed(2)}</p>
                    <div class="progress-bar-container large">
                        <div class="progress-bar" style="width: ${fin.percent}%">${fin.percent}% Cancelado</div>
                    </div>
                </div>
            `;
        }

        html += `</div>`;
        document.getElementById('detail-modal-body').innerHTML = html;
        document.getElementById('detail-modal').classList.remove('hidden');
    }

    /**
     * Motor de Consultas y Filtrados Dinámicos + Renderizador en Tarjetas Horizontales Responsivas
     */
    renderModuleCards(module) {
        const config = this.modulesConfig[module];
        const container = document.getElementById(config.container);
        if(!container) return;

        let list = [...this.db[config.dbKey]];

        // 1. Lectura del Buscador en tiempo real de su sección activa
        const searchInput = document.querySelector(`.search-input[data-module="${module}"]`);
        if (searchInput && searchInput.value.trim() !== "") {
            const query = searchInput.value.toLowerCase();
            list = list.filter(item => {
                return Object.values(item).some(val => String(val).toLowerCase().includes(query));
            });
        }

        // 2. Lectura e Inyección de Filtros de Selección Específicos por Módulo
        const filterSelect = document.querySelector(`.filter-select[data-module="${module}"]`);
        if (filterSelect && filterSelect.value !== "") {
            const filterType = filterSelect.getAttribute('data-filter'); // ej: stage, gender, type
            list = list.filter(item => item[filterType] === filterSelect.value);
        }

        // 3. Ordenamiento Ascendente y Descendente Adaptativo
        const sortSelect = document.querySelector(`.sort-select[data-module="${module}"]`);
        if (sortSelect) {
            const sortOrder = sortSelect.value;
            list.sort((a, b) => {
                let valA = a.title || a.names || a.date || a.amount || '';
                let valB = b.title || b.names || b.date || b.amount || '';
                
                if (typeof valA === 'string') {
                    return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
                } else {
                    return sortOrder === 'asc' ? valA - valB : valB - valA;
                }
            });
        }

        // Inyección Estructural HTML limpia en DOM de Tarjetas Horizontales
        container.innerHTML = '';
        if(list.length === 0) {
            container.innerHTML = `<div style="text-align:center; padding:2rem; color:var(--text-muted);">No se encontraron registros bajo los filtros aplicados.</div>`;
            return;
        }

        list.forEach(item => {
            const card = document.createElement('div');
            card.className = 'data-card';

            let infoHtml = `<div class="card-info-block">`;

            // Construcción modular de filas resumidas de datos para las tarjetas responsivas
            if (module === 'user') {
                infoHtml += `
                    <div class="info-item"><label>Usuario</label><span>${item.username}</span></div>
                    <div class="info-item"><label>Nombre Completo</label><span>${item.name}</span></div>
                    <div class="info-item"><label>Rol</label><span class="role-badge">${item.role}</span></div>
                `;
            } else if (module === 'client') {
                infoHtml += `
                    <div class="info-item"><label>DNI / Identidad</label><span>${item.dni}</span></div>
                    <div class="info-item"><label>Cliente</label><span>${item.names} ${item.subnames}</span></div>
                    <div class="info-item"><label>Contacto</label><span>${item.phone}</span></div>
                `;
            } else if (module === 'case') {
                const client = this.db.clients.find(c => c.id === item.clientId);
                const fin = this.calculateCaseFinances(item.id);
                infoHtml += `
                    <div class="info-item"><label>Caso Legal</label><span><b>${item.title}</b></span></div>
                    <div class="info-item"><label>Cliente Asignado</label><span>${client ? client.names : 'Desconocido'}</span></div>
                    <div class="info-item"><label>Etapa</label><span class="status-badge status-${item.stage.toLowerCase()}">${item.stage}</span></div>
                    <div class="info-item" style="min-width:140px"><label>Estado Financiero</label>
                        <div class="progress-bar-container"><div class="progress-bar" style="width:${fin.percent}%">${fin.percent}%</div></div>
                    </div>
                `;
            } else if (module === 'fee') {
                const legalCase = this.db.cases.find(c => c.id === item.caseId);
                infoHtml += `
                    <div class="info-item"><label>Concepto</label><span>${item.concept}</span></div>
                    <div class="info-item"><label>Caso Vinculado</label><span>${legalCase ? legalCase.title : 'N/A'}</span></div>
                    <div class="info-item"><label>Método de Pago</label><span><b>${item.type}</b></span></div>
                    <div class="info-item"><label>Monto</label><span style="color:var(--success); font-weight:700">S/. ${parseFloat(item.amount).toFixed(2)}</span></div>
                `;
            } else {
                // Estructura adaptativa simplificada por defecto para hitos (Audiencias, Diligencias, Documentos, Resoluciones)
                const legalCase = this.db.cases.find(c => c.id === item.caseId);
                infoHtml += `
                    <div class="info-item"><label>Elemento de Control</label><span>${item.title || item.name || item.reason || item.docName}</span></div>
                    <div class="info-item"><label>Caso Asociado</label><span>${legalCase ? legalCase.title : 'N/A'}</span></div>
                    <div class="info-item"><label>Fecha programada / Registro</label><span><i class="fa-regular fa-calendar-days"></i> ${item.date || item.issueDate}</span></div>
                `;
            }

            infoHtml += `</div>`; // Fin de block-info

            // Panel Lateral Derecho de Acciones del Componente
            const actionsHtml = `
                <div class="card-actions">
                    <button class="btn btn-secondary btn-icon" onclick="app.viewDetail('${module}', '${item.id}')" title="Ver Ficha"><i class="fa-solid fa-eye"></i></button>
                    <button class="btn btn-primary btn-icon" onclick="app.openCrudModal('${module}', '${item.id}')" title="Editar"><i class="fa-solid fa-pen-to-square"></i></button>
                    <button class="btn btn-danger btn-icon" onclick="app.deleteRecord('${module}', '${item.id}')" title="Eliminar"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;

            card.innerHTML = infoHtml + actionsHtml;
            container.appendChild(card);
        });
    }

    /**
     * Calculador de Balances de Honorarios para Casos Jurídicos
     */
    calculateCaseFinances(caseId) {
        const legalCase = this.db.cases.find(c => c.id === caseId);
        if(!legalCase) return { total: 0, paid: 0, pending: 0, percent: 0 };

        const total = parseFloat(legalCase.totalCost) || 0;
        const paid = this.db.fees
            .filter(f => f.caseId === caseId)
            .reduce((sum, f) => sum + (parseFloat(f.amount) || 0), 0);

        const pending = total - paid;
        const percent = total > 0 ? Math.min(Math.round((paid / total) * 100), 100) : 0;

        return { total, paid, pending, percent };
    }

    /**
     * Analítica en Tiempo Real: Dashboard de Estadísticas y Gráficos Nativos
     */
    updateDashboardStats() {
        if(!this.currentUser) return;

        // Cálculos Métricos Fundamentales
        document.getElementById('stat-clients').textContent = this.db.clients.length;
        document.getElementById('stat-cases').textContent = this.db.cases.length;
        document.getElementById('stat-active-cases').textContent = this.db.cases.filter(c => c.stage !== 'Archivado').length;
        document.getElementById('stat-archived-cases').textContent = this.db.cases.filter(c => c.stage === 'Archivado').length;
        document.getElementById('stat-hearings').textContent = this.db.hearings.length;
        document.getElementById('stat-docs').textContent = this.db.documents.length;

        // Finanzas globales
        let globalTotalCost = 0;
        this.db.cases.forEach(c => globalTotalCost += (parseFloat(c.totalCost) || 0));
        
        let globalPaid = 0;
        this.db.fees.forEach(f => globalPaid += (parseFloat(f.amount) || 0));

        const globalPending = Math.max(0, globalTotalCost - globalPaid);
        const globalPercent = globalTotalCost > 0 ? Math.min(Math.round((globalPaid / globalTotalCost) * 100), 100) : 0;

        document.getElementById('stat-paid').textContent = `S/. ${globalPaid.toFixed(2)}`;
        document.getElementById('stat-pending').textContent = `S/. ${globalPending.toFixed(2)}`;
        
        // Renderizar componente gráfico nativo CSS
        const progressChart = document.getElementById('dashboard-finance-progress');
        if(progressChart) {
            progressChart.style.width = `${globalPercent}%`;
            progressChart.textContent = `${globalPercent}% Cobrado`;
        }
    }

    /**
     * Motor Supervisor Automatizado de Fechas Próximas y Centro de Alertas Críticas
     */
    checkSystemAlerts() {
        const alertListContainer = document.getElementById('notification-list');
        const alertCounter = document.getElementById('notification-count');
        if(!alertListContainer) return;

        alertListContainer.innerHTML = '';
        let alertsCount = 0;
        const today = new Date();
        const limitDate = new Date();
        limitDate.setDate(today.getDate() + 4); // Margen preventivo de 4 días para audiencias o vencimientos

        // Monitorear Audiencias Próximas
        this.db.hearings.forEach(h => {
            const hDate = new Date(h.date + 'T00:00:00');
            if (hDate >= today && hDate <= limitDate) {
                alertsCount++;
                alertListContainer.innerHTML += `<div class="notification-item urgent"><i class="fa-solid fa-gavel" style="color:var(--danger)"></i> <b>Audiencia Inminente:</b> ${h.reason} el ${h.date} a las ${h.time}</div>`;
            }
        });

        // Monitorear Diligencias de Agenda Urgentes
        this.db.diligences.forEach(d => {
            const dDate = new Date(d.date + 'T00:00:00');
            if (dDate >= today && dDate <= limitDate) {
                alertsCount++;
                alertListContainer.innerHTML += `<div class="notification-item urgent"><i class="fa-solid fa-calendar-check" style="color:var(--warning)"></i> <b>Diligencia Próxima:</b> ${d.docName} fijada el ${d.date}</div>`;
            }
        });

        // Completar estados si se encuentra vacío
        if(alertsCount === 0) {
            alertListContainer.innerHTML = `<div style="padding:1rem; text-align:center; font-size:0.85rem; color:var(--text-muted);">Estudio al día. No hay alertas críticas programadas.</div>`;
        }

        alertCounter.textContent = alertsCount;
    }

    /**
     * Sistema de Notificaciones Visuales de Interfaz Estilo Toast
     */
    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icons = { success: 'fa-circle-check', danger: 'fa-circle-xmark', info: 'fa-circle-info' };
        toast.innerHTML = `<i class="fa-solid ${icons[type]}"></i> <span>${message}</span>`;
        
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 4000);
    }

    /**
     * Módulo de Copias de Seguridad: Exportar Base de Datos a JSON Seguro
     */
    exportDataJSON() {
        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(this.db, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute("href", dataStr);
        downloadAnchor.setAttribute("download", `JUSTISIS_BACKUP_${new Date().toISOString().slice(0,10)}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
        this.showToast("Copia de seguridad exportada con éxito.", "success");
    }

    /**
     * Módulo de Copias de Seguridad: Importación y Validación Estructural del JSON
     */
    importDataJSON(e) {
        const fileReader = new FileReader();
        const file = e.target.files[0];
        if (!file) return;

        fileReader.onload = (event) => {
            try {
                const parsedData = JSON.parse(event.target.result);
                
                // Validación estricta del esquema estructural de datos antes de impactar LocalStorage
                const requiredKeys = ['users', 'clients', 'cases', 'documents', 'hearings', 'diligences', 'resolutions', 'fees'];
                const hasValidStructure = requiredKeys.every(key => Array.isArray(parsedData[key]));

                if (hasValidStructure) {
                    this.db = parsedData;
                    this.saveDatabase();
                    this.showToast("Base de datos restaurada correctamente.", "success");
                    this.updateDashboardStats();
                    this.switchView('dashboard-section');
                } else {
                    this.showToast("Error de integridad: El archivo JSON no posee la estructura legítima de JUSTISIS.", "danger");
                }
            } catch (err) {
                this.showToast("Error crítico al procesar el archivo de respaldo.", "danger");
            }
        };
        fileReader.readAsText(file);
    }
}

// Inicialización de la Instancia de Aplicación Global en Contexto de Navegador
const app = new JustIsisApp();
