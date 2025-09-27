// Enhanced Form Builder Application with Authentication
class FormBuilder {
    constructor() {
        this.formElements = [];
        this.selectedElement = null;
        this.elementCounter = 0;
        this.currentUser = null;
        this.currentTheme = 'default';
        this.currentFormId = null;
        this.apiBaseUrl = 'http://localhost:3000/api';
        this.init();
    }

    init() {
        this.setupAuthentication();
        this.setupDragAndDrop();
        this.setupEventListeners();
        this.setupThemeSystem();
        this.hideDropZoneContent();
        this.checkAuthState();
    }

    setupAuthentication() {
        // Check if user is already logged in
        const token = localStorage.getItem('formBuilderToken');
        if (token) {
            this.verifyTokenAndLoadUser(token);
        } else {
            this.showAuth();
        }

        // Login form
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin();
        });

        // Register form
        document.getElementById('registerForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister();
        });

        // Auth navigation
        document.getElementById('showRegister').addEventListener('click', (e) => {
            e.preventDefault();
            this.showAuthPage('register');
        });

        document.getElementById('showLogin').addEventListener('click', (e) => {
            e.preventDefault();
            this.showAuthPage('login');
        });

        // Logout
        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.handleLogout();
        });
    }

    async handleLogin() {
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;
        const rememberMe = document.getElementById('rememberMe').checked;

        if (!email || !password) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (data.success) {
                this.currentUser = data.data.user;
                localStorage.setItem('formBuilderToken', data.data.token);
                if (rememberMe) {
                    localStorage.setItem('formBuilderRemember', 'true');
                }
                this.updateUserName();
                this.showApp();
                this.showNotification('Welcome back!', 'success');
                await this.loadUserForms();
            } else {
                this.showNotification(data.message || 'Login failed', 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showNotification('Network error. Please try again.', 'error');
        }
    }

    async handleRegister() {
        const name = document.getElementById('registerName').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const agreeTerms = document.getElementById('agreeTerms').checked;

        // Validation
        if (!name || !email || !password || !confirmPassword) {
            this.showNotification('Please fill in all fields', 'error');
            return;
        }

        if (password !== confirmPassword) {
            this.showNotification('Passwords do not match', 'error');
            return;
        }

        if (!agreeTerms) {
            this.showNotification('Please agree to the terms of service', 'error');
            return;
        }

        try {
            const response = await fetch(`${this.apiBaseUrl}/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ name, email, password, confirmPassword })
            });

            const data = await response.json();

            if (data.success) {
                this.currentUser = data.data.user;
                localStorage.setItem('formBuilderToken', data.data.token);
                this.updateUserName();
                this.showApp();
                this.showNotification('Account created successfully!', 'success');
                await this.loadUserForms();
            } else {
                this.showNotification(data.message || 'Registration failed', 'error');
                if (data.errors) {
                    data.errors.forEach(error => {
                        this.showNotification(error, 'error');
                    });
                }
            }
        } catch (error) {
            console.error('Registration error:', error);
            this.showNotification('Network error. Please try again.', 'error');
        }
    }

    async handleLogout() {
        const token = localStorage.getItem('formBuilderToken');
        
        try {
            if (token) {
                await fetch(`${this.apiBaseUrl}/auth/logout`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json',
                    }
                });
            }
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            localStorage.removeItem('formBuilderToken');
            localStorage.removeItem('formBuilderRemember');
            this.currentUser = null;
            this.showAuth();
            this.showNotification('Logged out successfully', 'info');
        }
    }

    showAuthPage(page) {
        document.querySelectorAll('.auth-page').forEach(p => p.classList.remove('active'));
        document.getElementById(page + 'Page').classList.add('active');
    }

    showAuth() {
        document.getElementById('authContainer').style.display = 'flex';
        document.getElementById('appContainer').style.display = 'none';
    }

    showApp() {
        document.getElementById('authContainer').style.display = 'none';
        document.getElementById('appContainer').style.display = 'flex';
    }

    updateUserName() {
        if (this.currentUser) {
            document.getElementById('userName').textContent = this.currentUser.name;
        }
    }

    async verifyTokenAndLoadUser(token) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/auth/profile`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                }
            });

            const data = await response.json();

            if (data.success) {
                this.currentUser = data.data.user;
                this.updateUserName();
                this.showApp();
                await this.loadUserForms();
            } else {
                localStorage.removeItem('formBuilderToken');
                this.showAuth();
            }
        } catch (error) {
            console.error('Token verification error:', error);
            localStorage.removeItem('formBuilderToken');
            this.showAuth();
        }
    }

    async loadUserForms() {
        try {
            const token = localStorage.getItem('formBuilderToken');
            const response = await fetch(`${this.apiBaseUrl}/forms`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                }
            });

            const data = await response.json();
            
            if (data.success) {
                // You can use this data to show user's saved forms
                console.log('User forms loaded:', data.data.forms);
                this.showNotification(`Loaded ${data.data.forms.length} saved forms`, 'success');
            }
        } catch (error) {
            console.error('Load forms error:', error);
        }
    }

    async saveForm() {
        if (this.formElements.length === 0) {
            this.showNotification('Cannot save empty form', 'error');
            return;
        }

        try {
            const token = localStorage.getItem('formBuilderToken');
            const formData = {
                title: `Form ${new Date().toLocaleDateString()}`,
                description: 'Form created with FormCraft Pro',
                form_data: this.formElements,
                is_public: false
            };

            const url = this.currentFormId ? 
                `${this.apiBaseUrl}/forms/${this.currentFormId}` : 
                `${this.apiBaseUrl}/forms`;

            
            const method = this.currentFormId ? 'PUT' : 'POST';

            const response = await fetch(url, {
                method: method,
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (data.success) {
                this.currentFormId = data.data.form.id;
                this.showNotification('Form saved successfully!', 'success');
            } else {
                this.showNotification(data.message || 'Failed to save form', 'error');
            }
        } catch (error) {
            console.error('Save form error:', error);
            this.showNotification('Network error. Please try again.', 'error');
        }
    }

    checkAuthState() {
        // Auto-logout after 24 hours
        if (this.currentUser) {
            const loginTime = new Date(this.currentUser.loginTime);
            const now = new Date();
            const hoursDiff = (now - loginTime) / (1000 * 60 * 60);
            
            if (hoursDiff > 24) {
                this.handleLogout();
            }
        }
    }

    setupThemeSystem() {
        const themeButtons = document.querySelectorAll('.theme-btn');
        themeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const theme = btn.dataset.theme;
                this.setTheme(theme);
                
                themeButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        // Load saved theme
        const savedTheme = localStorage.getItem('formBuilderTheme') || 'default';
        this.setTheme(savedTheme);
        document.querySelector(`[data-theme="${savedTheme}"]`).classList.add('active');
    }

    setTheme(theme) {
        this.currentTheme = theme;
        document.body.setAttribute('data-theme', theme);
        localStorage.setItem('formBuilderTheme', theme);
    }

    setupDragAndDrop() {
        const elementItems = document.querySelectorAll('.element-item');
        const dropZone = document.getElementById('dropZone');

        // Make elements draggable
        elementItems.forEach(item => {
            item.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', item.dataset.type);
                e.dataTransfer.effectAllowed = 'copy';
            });
        });

        // Drop zone events
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            dropZone.classList.add('drag-over');
        });

        dropZone.addEventListener('dragleave', (e) => {
            if (!dropZone.contains(e.relatedTarget)) {
                dropZone.classList.remove('drag-over');
            }
        });

        dropZone.addEventListener('drop', (e) => {
            e.preventDefault();
            dropZone.classList.remove('drag-over');
            
            const elementType = e.dataTransfer.getData('text/plain');
            this.addFormElement(elementType);
        });
    }

    setupEventListeners() {
        // Save button
        document.getElementById('saveBtn').addEventListener('click', () => {
            this.saveForm();
        });

        // Preview button
        document.getElementById('previewBtn').addEventListener('click', () => {
            this.showPreview();
        });

        // Export button
        document.getElementById('exportBtn').addEventListener('click', () => {
            this.showExportModal();
        });

        // Clear button
        document.getElementById('clearBtn').addEventListener('click', () => {
            this.clearForm();
        });

        // Panel tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tab = btn.dataset.tab;
                this.switchTab(tab);
                
                document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });

        // Modal close buttons
        document.getElementById('closePreview').addEventListener('click', () => {
            this.hideModal('previewModal');
        });

        document.getElementById('closeExport').addEventListener('click', () => {
            this.hideModal('exportModal');
        });

        // Export options
        document.getElementById('exportHtml').addEventListener('click', () => {
            this.exportAsHTML();
        });

        document.getElementById('exportJson').addEventListener('click', () => {
            this.exportAsJSON();
        });

        // Close modals when clicking outside
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    this.hideModal(modal.id);
                }
            });
        });
    }

    switchTab(tab) {
        document.querySelectorAll('.properties-content, .styling-content, .validation-content').forEach(content => {
            content.style.display = 'none';
        });
        
        const contentMap = {
            properties: 'propertiesContent',
            styling: 'stylingContent',
            validation: 'validationContent'
        };
        
        document.getElementById(contentMap[tab]).style.display = 'flex';
        
        if (this.selectedElement) {
            if (tab === 'styling') {
                this.showStylingOptions();
            } else if (tab === 'validation') {
                this.showValidationOptions();
            }
        }
    }

    hideDropZoneContent() {
        const dropZoneContent = document.querySelector('.drop-zone-content');
        if (this.formElements.length > 0) {
            dropZoneContent.style.display = 'none';
        } else {
            dropZoneContent.style.display = 'block';
        }
    }

    addFormElement(type) {
        const elementId = `element_${this.elementCounter++}`;
        const element = {
            id: elementId,
            type: type,
            label: this.getDefaultLabel(type),
            placeholder: this.getDefaultPlaceholder(type),
            required: false,
            options: this.getDefaultOptions(type),
            min: type === 'number' || type === 'range' ? 0 : null,
            max: type === 'number' || type === 'range' ? 100 : null,
            step: type === 'number' || type === 'range' ? 1 : null,
            accept: type === 'file' ? '*' : null,
            multiple: type === 'file' ? false : null,
            minLength: null,
            maxLength: null,
            pattern: null,
            style: {
                width: '100%',
                backgroundColor: 'transparent',
                borderColor: 'var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '1rem',
                fontSize: '1rem'
            }
        };

        this.formElements.push(element);
        this.renderFormElement(element);
        this.hideDropZoneContent();
        this.selectElement(elementId);
        this.showNotification(`${this.getDefaultLabel(type)} added successfully!`, 'success');
    }

    getDefaultLabel(type) {
        const labels = {
            text: 'Text Input',
            email: 'Email Address',
            password: 'Password',
            number: 'Number',
            textarea: 'Message',
            select: 'Select Option',
            checkbox: 'Checkbox',
            radio: 'Radio Button',
            date: 'Date',
            button: 'Button',
            file: 'File Upload',
            color: 'Color Picker',
            range: 'Range Slider',
            url: 'URL Input',
            tel: 'Phone Number',
            time: 'Time Picker',
            'datetime-local': 'Date & Time',
            search: 'Search Input',
            hidden: 'Hidden Field'
        };
        return labels[type] || 'Form Field';
    }

    getDefaultPlaceholder(type) {
        const placeholders = {
            text: 'Enter text...',
            email: 'Enter email address...',
            password: 'Enter password...',
            number: 'Enter number...',
            textarea: 'Enter your message...',
            select: 'Choose an option...',
            checkbox: '',
            radio: '',
            date: '',
            button: '',
            file: '',
            color: '',
            range: '',
            url: 'Enter URL...',
            tel: 'Enter phone number...',
            time: '',
            'datetime-local': '',
            search: 'Search...',
            hidden: ''
        };
        return placeholders[type] || '';
    }

    getDefaultOptions(type) {
        if (type === 'select' || type === 'radio') {
            return ['Option 1', 'Option 2'];
        }
        return null;
    }

    renderFormElement(element) {
        const formElementsContainer = document.getElementById('formElements');
        const elementDiv = document.createElement('div');
        elementDiv.className = 'form-element';
        elementDiv.dataset.elementId = element.id;
        elementDiv.innerHTML = this.getElementHTML(element);
        
        // Add event listeners
        elementDiv.addEventListener('click', (e) => {
            if (!e.target.classList.contains('control-btn')) {
                this.selectElement(element.id);
            }
        });

        // Add control buttons
        const controlsDiv = document.createElement('div');
        controlsDiv.className = 'form-element-controls';
        controlsDiv.innerHTML = `
            <button class="control-btn edit" onclick="formBuilder.editElement('${element.id}')">
                <i class="fas fa-edit"></i>
            </button>
            <button class="control-btn delete" onclick="formBuilder.deleteElement('${element.id}')">
                <i class="fas fa-trash"></i>
            </button>
        `;
        elementDiv.appendChild(controlsDiv);

        // Add element to the grid container
        formElementsContainer.appendChild(elementDiv);
        
        // Add animation for new elements
        elementDiv.style.opacity = '0';
        elementDiv.style.transform = 'translateY(20px)';
        setTimeout(() => {
            elementDiv.style.transition = 'all 0.3s ease';
            elementDiv.style.opacity = '1';
            elementDiv.style.transform = 'translateY(0)';
        }, 50);
    }

    getElementHTML(element) {
        const { type, label, placeholder, required, options, min, max, step, accept, multiple } = element;
        
        let inputHTML = '';
        
        switch (type) {
            case 'textarea':
                inputHTML = `<textarea class="form-field" placeholder="${placeholder}" ${required ? 'required' : ''}></textarea>`;
                break;
            case 'select':
                const optionsHTML = options.map(option => `<option value="${option}">${option}</option>`).join('');
                inputHTML = `<select class="form-field" ${required ? 'required' : ''}>${optionsHTML}</select>`;
                break;
            case 'checkbox':
                inputHTML = `<input type="checkbox" class="form-field" ${required ? 'required' : ''}>`;
                break;
            case 'radio':
                const radioHTML = options.map((option, index) => 
                    `<label><input type="radio" name="${element.id}" value="${option}" ${required ? 'required' : ''}> ${option}</label>`
                ).join('<br>');
                inputHTML = radioHTML;
                break;
            case 'button':
                inputHTML = `<button type="button" class="btn btn-primary">${label}</button>`;
                break;
            case 'file':
                inputHTML = `<input type="file" class="form-field" ${accept ? `accept="${accept}"` : ''} ${multiple ? 'multiple' : ''} ${required ? 'required' : ''}>`;
                break;
            case 'color':
                inputHTML = `<input type="color" class="form-field" ${required ? 'required' : ''}>`;
                break;
            case 'range':
                inputHTML = `<input type="range" class="form-field" min="${min || 0}" max="${max || 100}" step="${step || 1}" ${required ? 'required' : ''}>`;
                break;
            default:
                inputHTML = `<input type="${type}" class="form-field" placeholder="${placeholder}" ${required ? 'required' : ''} ${min !== null ? `min="${min}"` : ''} ${max !== null ? `max="${max}"` : ''} ${step !== null ? `step="${step}"` : ''}>`;
        }

        if (type === 'radio') {
            return `<div class="form-label">${label}${required ? ' *' : ''}</div>${inputHTML}`;
        } else if (type === 'checkbox') {
            return `<label class="form-label"><input type="checkbox" ${required ? 'required' : ''}> ${label}${required ? ' *' : ''}</label>`;
        } else if (type === 'button') {
            return inputHTML;
        } else if (type === 'hidden') {
            return `<input type="hidden" name="${element.id}" value="">`;
        } else {
            return `<label class="form-label">${label}${required ? ' *' : ''}</label>${inputHTML}`;
        }
    }

    selectElement(elementId) {
        // Remove previous selection
        document.querySelectorAll('.form-element').forEach(el => {
            el.classList.remove('selected');
        });

        // Select new element
        const elementDiv = document.querySelector(`[data-element-id="${elementId}"]`);
        if (elementDiv) {
            elementDiv.classList.add('selected');
            this.selectedElement = this.formElements.find(el => el.id === elementId);
            this.showProperties();
        }
    }

    showProperties() {
        const propertiesContent = document.getElementById('propertiesContent');
        
        if (!this.selectedElement) {
            propertiesContent.innerHTML = '<p class="no-selection">Select an element to edit its properties</p>';
            return;
        }

        const element = this.selectedElement;
        propertiesContent.innerHTML = `
            <div class="property-group">
                <label class="property-label">Label</label>
                <input type="text" class="property-input" id="propLabel" value="${element.label}">
            </div>
            <div class="property-group">
                <label class="property-label">Placeholder</label>
                <input type="text" class="property-input" id="propPlaceholder" value="${element.placeholder}">
            </div>
            <div class="property-group">
                <label class="property-label">
                    <input type="checkbox" id="propRequired" ${element.required ? 'checked' : ''}> Required
                </label>
            </div>
            ${element.options ? this.getOptionsHTML(element) : ''}
            ${element.type === 'number' || element.type === 'range' ? this.getNumberPropertiesHTML(element) : ''}
            ${element.type === 'file' ? this.getFilePropertiesHTML(element) : ''}
            <div class="property-group">
                <button class="btn btn-primary" onclick="formBuilder.updateElement()">Update Element</button>
            </div>
        `;

        // Add event listeners for property changes
        document.getElementById('propLabel').addEventListener('input', () => {
            element.label = document.getElementById('propLabel').value;
            this.updateElementDisplay();
        });

        document.getElementById('propPlaceholder').addEventListener('input', () => {
            element.placeholder = document.getElementById('propPlaceholder').value;
            this.updateElementDisplay();
        });

        document.getElementById('propRequired').addEventListener('change', () => {
            element.required = document.getElementById('propRequired').checked;
            this.updateElementDisplay();
        });

        if (element.options) {
            this.setupOptionsListeners(element);
        }
    }

    getNumberPropertiesHTML(element) {
        return `
            <div class="property-group">
                <label class="property-label">Minimum Value</label>
                <input type="number" class="property-input" id="propMin" value="${element.min || 0}">
            </div>
            <div class="property-group">
                <label class="property-label">Maximum Value</label>
                <input type="number" class="property-input" id="propMax" value="${element.max || 100}">
            </div>
            <div class="property-group">
                <label class="property-label">Step</label>
                <input type="number" class="property-input" id="propStep" value="${element.step || 1}">
            </div>
        `;
    }

    getFilePropertiesHTML(element) {
        return `
            <div class="property-group">
                <label class="property-label">Accepted File Types</label>
                <input type="text" class="property-input" id="propAccept" value="${element.accept || '*'}">
            </div>
            <div class="property-group">
                <label class="property-label">
                    <input type="checkbox" id="propMultiple" ${element.multiple ? 'checked' : ''}> Allow Multiple Files
                </label>
            </div>
        `;
    }

    getOptionsHTML(element) {
        return `
            <div class="property-group">
                <label class="property-label">Options</label>
                <div id="optionsContainer">
                    ${element.options.map((option, index) => `
                        <div class="option-item" style="display: flex; gap: 0.5rem; margin-bottom: 0.5rem;">
                            <input type="text" class="property-input option-input" value="${option}" data-index="${index}">
                            <button class="control-btn delete" onclick="formBuilder.removeOption(${index})">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                    `).join('')}
                </div>
                <button class="btn btn-secondary" onclick="formBuilder.addOption()">Add Option</button>
            </div>
        `;
    }

    setupOptionsListeners(element) {
        document.querySelectorAll('.option-input').forEach(input => {
            input.addEventListener('input', (e) => {
                const index = parseInt(e.target.dataset.index);
                element.options[index] = e.target.value;
                this.updateElementDisplay();
            });
        });
    }

    showStylingOptions() {
        const stylingContent = document.getElementById('stylingContent');
        
        if (!this.selectedElement) {
            stylingContent.innerHTML = '<p class="no-selection">Select an element to customize its styling</p>';
            return;
        }

        const element = this.selectedElement;
        stylingContent.innerHTML = `
            <div class="property-group">
                <label class="property-label">Width</label>
                <input type="text" class="property-input" id="styleWidth" value="${element.style.width}">
            </div>
            <div class="property-group">
                <label class="property-label">Background Color</label>
                <input type="color" class="property-input" id="styleBackgroundColor" value="${element.style.backgroundColor}">
            </div>
            <div class="property-group">
                <label class="property-label">Border Color</label>
                <input type="color" class="property-input" id="styleBorderColor" value="${element.style.borderColor}">
            </div>
            <div class="property-group">
                <label class="property-label">Border Radius</label>
                <input type="text" class="property-input" id="styleBorderRadius" value="${element.style.borderRadius}">
            </div>
            <div class="property-group">
                <label class="property-label">Padding</label>
                <input type="text" class="property-input" id="stylePadding" value="${element.style.padding}">
            </div>
            <div class="property-group">
                <label class="property-label">Font Size</label>
                <input type="text" class="property-input" id="styleFontSize" value="${element.style.fontSize}">
            </div>
            <div class="property-group">
                <button class="btn btn-primary" onclick="formBuilder.updateElementStyle()">Update Style</button>
            </div>
        `;
    }

    showValidationOptions() {
        const validationContent = document.getElementById('validationContent');
        
        if (!this.selectedElement) {
            validationContent.innerHTML = '<p class="no-selection">Select an element to set validation rules</p>';
            return;
        }

        const element = this.selectedElement;
        validationContent.innerHTML = `
            <div class="property-group">
                <label class="property-label">Minimum Length</label>
                <input type="number" class="property-input" id="valMinLength" value="${element.minLength || ''}">
            </div>
            <div class="property-group">
                <label class="property-label">Maximum Length</label>
                <input type="number" class="property-input" id="valMaxLength" value="${element.maxLength || ''}">
            </div>
            <div class="property-group">
                <label class="property-label">Pattern (Regex)</label>
                <input type="text" class="property-input" id="valPattern" value="${element.pattern || ''}" placeholder="e.g., [0-9]{10} for phone">
            </div>
            <div class="property-group">
                <label class="property-label">Custom Error Message</label>
                <input type="text" class="property-input" id="valErrorMessage" value="${element.errorMessage || ''}">
            </div>
            <div class="property-group">
                <button class="btn btn-primary" onclick="formBuilder.updateValidation()">Update Validation</button>
            </div>
        `;
    }

    addOption() {
        if (this.selectedElement && this.selectedElement.options) {
            this.selectedElement.options.push(`Option ${this.selectedElement.options.length + 1}`);
            this.showProperties();
            this.updateElementDisplay();
        }
    }

    removeOption(index) {
        if (this.selectedElement && this.selectedElement.options && this.selectedElement.options.length > 1) {
            this.selectedElement.options.splice(index, 1);
            this.showProperties();
            this.updateElementDisplay();
        }
    }

    updateElement() {
        if (this.selectedElement) {
            // Update number properties
            if (this.selectedElement.type === 'number' || this.selectedElement.type === 'range') {
                this.selectedElement.min = parseFloat(document.getElementById('propMin')?.value) || 0;
                this.selectedElement.max = parseFloat(document.getElementById('propMax')?.value) || 100;
                this.selectedElement.step = parseFloat(document.getElementById('propStep')?.value) || 1;
            }

            // Update file properties
            if (this.selectedElement.type === 'file') {
                this.selectedElement.accept = document.getElementById('propAccept')?.value || '*';
                this.selectedElement.multiple = document.getElementById('propMultiple')?.checked || false;
            }

            this.updateElementDisplay();
            this.showNotification('Element updated successfully!', 'success');
        }
    }

    updateElementStyle() {
        if (this.selectedElement) {
            this.selectedElement.style = {
                width: document.getElementById('styleWidth')?.value || '100%',
                backgroundColor: document.getElementById('styleBackgroundColor')?.value || 'transparent',
                borderColor: document.getElementById('styleBorderColor')?.value || 'var(--border-color)',
                borderRadius: document.getElementById('styleBorderRadius')?.value || 'var(--radius-md)',
                padding: document.getElementById('stylePadding')?.value || '1rem',
                fontSize: document.getElementById('styleFontSize')?.value || '1rem'
            };
            this.updateElementDisplay();
            this.showNotification('Style updated successfully!', 'success');
        }
    }

    updateValidation() {
        if (this.selectedElement) {
            this.selectedElement.minLength = parseInt(document.getElementById('valMinLength')?.value) || null;
            this.selectedElement.maxLength = parseInt(document.getElementById('valMaxLength')?.value) || null;
            this.selectedElement.pattern = document.getElementById('valPattern')?.value || null;
            this.selectedElement.errorMessage = document.getElementById('valErrorMessage')?.value || null;
            this.showNotification('Validation rules updated!', 'success');
        }
    }

    updateElementDisplay() {
        if (this.selectedElement) {
            const elementDiv = document.querySelector(`[data-element-id="${this.selectedElement.id}"]`);
            if (elementDiv) {
                const labelElement = elementDiv.querySelector('.form-label');
                const inputElement = elementDiv.querySelector('.form-field, input, select, textarea');
                
                if (labelElement && this.selectedElement.type !== 'button') {
                    labelElement.textContent = this.selectedElement.label + (this.selectedElement.required ? ' *' : '');
                }
                
                if (inputElement) {
                    if (inputElement.type === 'text' || inputElement.type === 'email' || inputElement.type === 'password' || inputElement.type === 'number') {
                        inputElement.placeholder = this.selectedElement.placeholder;
                    }
                    inputElement.required = this.selectedElement.required;

                    // Apply custom styles
                    Object.assign(inputElement.style, this.selectedElement.style);
                }

                // Update options for select and radio
                if (this.selectedElement.type === 'select') {
                    const selectElement = elementDiv.querySelector('select');
                    if (selectElement) {
                        selectElement.innerHTML = this.selectedElement.options.map(option => 
                            `<option value="${option}">${option}</option>`
                        ).join('');
                    }
                } else if (this.selectedElement.type === 'radio') {
                    const radioContainer = elementDiv.querySelector('label').nextSibling;
                    if (radioContainer) {
                        radioContainer.innerHTML = this.selectedElement.options.map((option, index) => 
                            `<label><input type="radio" name="${this.selectedElement.id}" value="${option}" ${this.selectedElement.required ? 'required' : ''}> ${option}</label>`
                        ).join('<br>');
                    }
                }
            }
        }
    }

    editElement(elementId) {
        this.selectElement(elementId);
    }

    deleteElement(elementId) {
        if (confirm('Are you sure you want to delete this element?')) {
            this.formElements = this.formElements.filter(el => el.id !== elementId);
            const elementDiv = document.querySelector(`[data-element-id="${elementId}"]`);
            if (elementDiv) {
                elementDiv.remove();
            }
            
            if (this.selectedElement && this.selectedElement.id === elementId) {
                this.selectedElement = null;
                this.showProperties();
            }
            
            this.hideDropZoneContent();
            this.showNotification('Element deleted successfully!', 'info');
        }
    }

    clearForm() {
        if (confirm('Are you sure you want to clear the entire form?')) {
            this.formElements = [];
            this.selectedElement = null;
            this.elementCounter = 0;
            document.getElementById('formElements').innerHTML = '';
            this.hideDropZoneContent();
            this.showProperties();
            this.showNotification('Form cleared successfully!', 'info');
        }
    }

    showPreview() {
        const modal = document.getElementById('previewModal');
        const previewForm = document.getElementById('previewForm');
        
        previewForm.innerHTML = this.generatePreviewHTML();
        modal.classList.add('show');
    }

    generatePreviewHTML() {
        return this.formElements.map(element => {
            const { type, label, placeholder, required, options, min, max, step, accept, multiple } = element;
            
            let inputHTML = '';
            
            switch (type) {
                case 'textarea':
                    inputHTML = `<textarea class="form-field" placeholder="${placeholder}" ${required ? 'required' : ''}></textarea>`;
                    break;
                case 'select':
                    const optionsHTML = options.map(option => `<option value="${option}">${option}</option>`).join('');
                    inputHTML = `<select class="form-field" ${required ? 'required' : ''}>${optionsHTML}</select>`;
                    break;
                case 'checkbox':
                    inputHTML = `<input type="checkbox" class="form-field" ${required ? 'required' : ''}>`;
                    break;
                case 'radio':
                    const radioHTML = options.map((option, index) => 
                        `<label><input type="radio" name="${element.id}" value="${option}" ${required ? 'required' : ''}> ${option}</label>`
                    ).join('<br>');
                    inputHTML = radioHTML;
                    break;
                case 'button':
                    inputHTML = `<button type="button" class="btn btn-primary">${label}</button>`;
                    break;
                case 'file':
                    inputHTML = `<input type="file" class="form-field" ${accept ? `accept="${accept}"` : ''} ${multiple ? 'multiple' : ''} ${required ? 'required' : ''}>`;
                    break;
                case 'color':
                    inputHTML = `<input type="color" class="form-field" ${required ? 'required' : ''}>`;
                    break;
                case 'range':
                    inputHTML = `<input type="range" class="form-field" min="${min || 0}" max="${max || 100}" step="${step || 1}" ${required ? 'required' : ''}>`;
                    break;
                case 'hidden':
                    inputHTML = `<input type="hidden" name="${element.id}" value="">`;
                    break;
                default:
                    inputHTML = `<input type="${type}" class="form-field" placeholder="${placeholder}" ${required ? 'required' : ''} ${min !== null ? `min="${min}"` : ''} ${max !== null ? `max="${max}"` : ''} ${step !== null ? `step="${step}"` : ''}>`;
            }

            if (type === 'radio') {
                return `<div class="form-label">${label}${required ? ' *' : ''}</div>${inputHTML}`;
            } else if (type === 'checkbox') {
                return `<label class="form-label"><input type="checkbox" ${required ? 'required' : ''}> ${label}${required ? ' *' : ''}</label>`;
            } else if (type === 'button') {
                return inputHTML;
            } else if (type === 'hidden') {
                return inputHTML;
            } else {
                return `<label class="form-label">${label}${required ? ' *' : ''}</label>${inputHTML}`;
            }
        }).join('');
    }

    showExportModal() {
        const modal = document.getElementById('exportModal');
        modal.classList.add('show');
    }

    async exportAsHTML() {
        if (!this.currentFormId) {
            // If no saved form, create one first
            await this.saveForm();
            if (!this.currentFormId) {
                this.showNotification('Please save the form first', 'error');
                return;
            }
        }

        try {
            const token = localStorage.getItem('formBuilderToken');
            const response = await fetch(`${this.apiBaseUrl}/forms/${this.currentFormId}/export/html`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                }
            });

            if (response.ok) {
                const html = await response.text();
                const exportContent = document.getElementById('exportContent');
                exportContent.textContent = html;
            } else {
                this.showNotification('Failed to export HTML', 'error');
            }
        } catch (error) {
            console.error('Export HTML error:', error);
            this.showNotification('Network error during export', 'error');
        }
    }

    async exportAsJSON() {
        if (!this.currentFormId) {
            // If no saved form, create one first
            await this.saveForm();
            if (!this.currentFormId) {
                this.showNotification('Please save the form first', 'error');
                return;
            }
        }

        try {
            const token = localStorage.getItem('formBuilderToken');
            const response = await fetch(`${this.apiBaseUrl}/forms/${this.currentFormId}/export/json`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${token}`,
                }
            });

            if (response.ok) {
                const data = await response.json();
                const exportContent = document.getElementById('exportContent');
                exportContent.textContent = JSON.stringify(data, null, 2);
            } else {
                this.showNotification('Failed to export JSON', 'error');
            }
        } catch (error) {
            console.error('Export JSON error:', error);
            this.showNotification('Network error during export', 'error');
        }
    }

    generateHTMLForm() {
        const formHTML = this.formElements.map(element => {
            const { type, label, placeholder, required, options, min, max, step, accept, multiple } = element;
            
            let inputHTML = '';
            
            switch (type) {
                case 'textarea':
                    inputHTML = `<textarea name="${element.id}" placeholder="${placeholder}" ${required ? 'required' : ''}></textarea>`;
                    break;
                case 'select':
                    const optionsHTML = options.map(option => `<option value="${option}">${option}</option>`).join('');
                    inputHTML = `<select name="${element.id}" ${required ? 'required' : ''}>${optionsHTML}</select>`;
                    break;
                case 'checkbox':
                    inputHTML = `<input type="checkbox" name="${element.id}" value="yes" ${required ? 'required' : ''}>`;
                    break;
                case 'radio':
                    const radioHTML = options.map((option, index) => 
                        `<label><input type="radio" name="${element.id}" value="${option}" ${required ? 'required' : ''}> ${option}</label>`
                    ).join('<br>');
                    inputHTML = radioHTML;
                    break;
                case 'button':
                    inputHTML = `<button type="submit">${label}</button>`;
                    break;
                case 'file':
                    inputHTML = `<input type="file" name="${element.id}" ${accept ? `accept="${accept}"` : ''} ${multiple ? 'multiple' : ''} ${required ? 'required' : ''}>`;
                    break;
                case 'color':
                    inputHTML = `<input type="color" name="${element.id}" ${required ? 'required' : ''}>`;
                    break;
                case 'range':
                    inputHTML = `<input type="range" name="${element.id}" min="${min || 0}" max="${max || 100}" step="${step || 1}" ${required ? 'required' : ''}>`;
                    break;
                case 'hidden':
                    inputHTML = `<input type="hidden" name="${element.id}" value="">`;
                    break;
                default:
                    inputHTML = `<input type="${type}" name="${element.id}" placeholder="${placeholder}" ${required ? 'required' : ''} ${min !== null ? `min="${min}"` : ''} ${max !== null ? `max="${max}"` : ''} ${step !== null ? `step="${step}"` : ''}>`;
            }

            if (type === 'radio') {
                return `<div><label>${label}${required ? ' *' : ''}</label><br>${inputHTML}</div>`;
            } else if (type === 'checkbox') {
                return `<div><label><input type="checkbox" name="${element.id}" ${required ? 'required' : ''}> ${label}${required ? ' *' : ''}</label></div>`;
            } else if (type === 'button') {
                return inputHTML;
            } else if (type === 'hidden') {
                return inputHTML;
            } else {
                return `<div><label>${label}${required ? ' *' : ''}</label><br>${inputHTML}</div>`;
            }
        }).join('\n');

        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated Form - FormCraft Pro</title>
    <style>
        body { 
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            max-width: 600px; 
            margin: 0 auto; 
            padding: 20px; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            color: #333;
        }
        .form-container {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(20px);
            padding: 2rem;
            border-radius: 16px;
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
        }
        .form-field { 
            width: 100%; 
            padding: 12px; 
            margin: 8px 0; 
            border: 2px solid #e2e8f0; 
            border-radius: 8px; 
            font-size: 1rem;
            transition: all 0.3s ease;
        }
        .form-field:focus {
            outline: none;
            border-color: #667eea;
            box-shadow: 0 0 0 3px rgba(102, 126, 234, 0.1);
        }
        label { 
            display: block; 
            margin-top: 16px; 
            font-weight: 600; 
            color: #2d3748;
        }
        button { 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white; 
            padding: 12px 24px; 
            border: none; 
            border-radius: 8px; 
            cursor: pointer; 
            font-weight: 600;
            transition: all 0.3s ease;
        }
        button:hover { 
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }
    </style>
</head>
<body>
    <div class="form-container">
        <h1>Generated Form</h1>
        <form>
            ${formHTML}
        </form>
    </div>
</body>
</html>`;
    }

    hideModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.remove('show');
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
        `;

        // Add styles
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6'};
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 10000;
            animation: slideInRight 0.3s ease;
            max-width: 300px;
        `;

        document.body.appendChild(notification);

        // Remove after 3 seconds
        setTimeout(() => {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(notification);
            }, 300);
        }, 3000);
    }
}

// Add notification animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
    .notification-content {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
`;
document.head.appendChild(style);

// Initialize the form builder when the page loads
let formBuilder;
document.addEventListener('DOMContentLoaded', () => {
    formBuilder = new FormBuilder();
});