const express = require('express');
const Joi = require('joi');
const { pool } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const formSchema = Joi.object({
    title: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(500).optional().allow(''),
    form_data: Joi.object().required(),
    is_public: Joi.boolean().optional()
});

const formUpdateSchema = Joi.object({
    title: Joi.string().min(1).max(200).optional(),
    description: Joi.string().max(500).optional().allow(''),
    form_data: Joi.object().optional(),
    is_public: Joi.boolean().optional(),
    is_active: Joi.boolean().optional()
});

// Create new form
router.post('/', verifyToken, async (req, res) => {
    try {
        const { error, value } = formSchema.validate(req.body);
        if (error) {
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: error.details.map(detail => detail.message)
            });
        }

        const { title, description, form_data, is_public = false } = value;

        const [result] = await pool.execute(
            'INSERT INTO forms (user_id, title, description, form_data, is_public) VALUES (?, ?, ?, ?, ?)',
            [req.user.id, title, description, JSON.stringify(form_data), is_public]
        );

        const formId = result.insertId;

        // Get created form
        const [forms] = await pool.execute(
            'SELECT * FROM forms WHERE id = ?',
            [formId]
        );

        const form = forms[0];
        form.form_data = JSON.parse(form.form_data);

        res.status(201).json({
            success: true,
            message: 'Form created successfully',
            data: { form }
        });

    } catch (error) {
        console.error('Create form error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get all forms for current user
router.get('/', verifyToken, async (req, res) => {
    try {
        const { page = 1, limit = 10, search = '' } = req.query;
        const offset = (page - 1) * limit;

        let query = `
            SELECT id, title, description, is_public, is_active, created_at, updated_at,
                   (SELECT COUNT(*) FROM form_submissions WHERE form_id = forms.id) as submission_count
            FROM forms 
            WHERE user_id = ?
        `;
        const queryParams = [req.user.id];

        if (search) {
            query += ' AND (title LIKE ? OR description LIKE ?)';
            queryParams.push(`%${search}%`, `%${search}%`);
        }

        query += ' ORDER BY updated_at DESC LIMIT ? OFFSET ?';
        queryParams.push(parseInt(limit), parseInt(offset));

        const [forms] = await pool.execute(query, queryParams);

        // Get total count for pagination
        let countQuery = 'SELECT COUNT(*) as total FROM forms WHERE user_id = ?';
        const countParams = [req.user.id];

        if (search) {
            countQuery += ' AND (title LIKE ? OR description LIKE ?)';
            countParams.push(`%${search}%`, `%${search}%`);
        }

        const [countResult] = await pool.execute(countQuery, countParams);
        const total = countResult[0].total;

        res.json({
            success: true,
            data: {
                forms,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });

    } catch (error) {
        console.error('Get forms error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get specific form by ID
router.get('/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        const [forms] = await pool.execute(
            'SELECT * FROM forms WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (forms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Form not found'
            });
        }

        const form = forms[0];
        form.form_data = JSON.parse(form.form_data);

        // Get submission count
        const [submissions] = await pool.execute(
            'SELECT COUNT(*) as count FROM form_submissions WHERE form_id = ?',
            [id]
        );

        form.submission_count = submissions[0].count;

        res.json({
            success: true,
            data: { form }
        });

    } catch (error) {
        console.error('Get form error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Update form
router.put('/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { error, value } = formUpdateSchema.validate(req.body);
        
        if (error) {
            return res.status(400).json({
                success: false,
                message: 'Validation error',
                errors: error.details.map(detail => detail.message)
            });
        }

        // Check if form exists and belongs to user
        const [existingForms] = await pool.execute(
            'SELECT id FROM forms WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (existingForms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Form not found'
            });
        }

        // Build update query
        const updateFields = [];
        const updateValues = [];

        Object.keys(value).forEach(key => {
            if (value[key] !== undefined) {
                if (key === 'form_data') {
                    updateFields.push(`${key} = ?`);
                    updateValues.push(JSON.stringify(value[key]));
                } else {
                    updateFields.push(`${key} = ?`);
                    updateValues.push(value[key]);
                }
            }
        });

        if (updateFields.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'No fields to update'
            });
        }

        updateValues.push(id);

        await pool.execute(
            `UPDATE forms SET ${updateFields.join(', ')} WHERE id = ?`,
            updateValues
        );

        // Get updated form
        const [updatedForms] = await pool.execute(
            'SELECT * FROM forms WHERE id = ?',
            [id]
        );

        const form = updatedForms[0];
        form.form_data = JSON.parse(form.form_data);

        res.json({
            success: true,
            message: 'Form updated successfully',
            data: { form }
        });

    } catch (error) {
        console.error('Update form error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Delete form
router.delete('/:id', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        // Check if form exists and belongs to user
        const [existingForms] = await pool.execute(
            'SELECT id FROM forms WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (existingForms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Form not found'
            });
        }

        // Delete form (cascade will handle submissions)
        await pool.execute('DELETE FROM forms WHERE id = ?', [id]);

        res.json({
            success: true,
            message: 'Form deleted successfully'
        });

    } catch (error) {
        console.error('Delete form error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Duplicate form
router.post('/:id/duplicate', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        // Get original form
        const [forms] = await pool.execute(
            'SELECT * FROM forms WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (forms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Form not found'
            });
        }

        const originalForm = forms[0];
        const newTitle = `${originalForm.title} (Copy)`;

        // Create duplicate
        const [result] = await pool.execute(
            'INSERT INTO forms (user_id, title, description, form_data, is_public) VALUES (?, ?, ?, ?, ?)',
            [req.user.id, newTitle, originalForm.description, originalForm.form_data, false]
        );

        const newFormId = result.insertId;

        // Get created form
        const [newForms] = await pool.execute(
            'SELECT * FROM forms WHERE id = ?',
            [newFormId]
        );

        const newForm = newForms[0];
        newForm.form_data = JSON.parse(newForm.form_data);

        res.status(201).json({
            success: true,
            message: 'Form duplicated successfully',
            data: { form: newForm }
        });

    } catch (error) {
        console.error('Duplicate form error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Export form as HTML
router.get('/:id/export/html', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        const [forms] = await pool.execute(
            'SELECT * FROM forms WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (forms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Form not found'
            });
        }

        const form = forms[0];
        const formData = JSON.parse(form.form_data);

        // Generate HTML
        const html = generateHTMLForm(form.title, formData);

        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Content-Disposition', `attachment; filename="${form.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.html"`);
        res.send(html);

    } catch (error) {
        console.error('Export HTML error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Export form as JSON
router.get('/:id/export/json', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        const [forms] = await pool.execute(
            'SELECT * FROM forms WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (forms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Form not found'
            });
        }

        const form = forms[0];
        form.form_data = JSON.parse(form.form_data);

        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${form.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json"`);
        res.json({
            success: true,
            data: { form }
        });

    } catch (error) {
        console.error('Export JSON error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Get form submissions
router.get('/:id/submissions', verifyToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { page = 1, limit = 10 } = req.query;
        const offset = (page - 1) * limit;

        // Check if form exists and belongs to user
        const [forms] = await pool.execute(
            'SELECT id FROM forms WHERE id = ? AND user_id = ?',
            [id, req.user.id]
        );

        if (forms.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Form not found'
            });
        }

        const [submissions] = await pool.execute(
            'SELECT * FROM form_submissions WHERE form_id = ? ORDER BY submitted_at DESC LIMIT ? OFFSET ?',
            [id, parseInt(limit), parseInt(offset)]
        );

        // Parse submission data
        submissions.forEach(submission => {
            submission.submission_data = JSON.parse(submission.submission_data);
        });

        // Get total count
        const [countResult] = await pool.execute(
            'SELECT COUNT(*) as total FROM form_submissions WHERE form_id = ?',
            [id]
        );
        const total = countResult[0].total;

        res.json({
            success: true,
            data: {
                submissions,
                pagination: {
                    page: parseInt(page),
                    limit: parseInt(limit),
                    total,
                    pages: Math.ceil(total / limit)
                }
            }
        });

    } catch (error) {
        console.error('Get submissions error:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error'
        });
    }
});

// Helper function to generate HTML form
function generateHTMLForm(title, formData) {
    const formHTML = formData.map(element => {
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
    <title>${title} - FormCraft Pro</title>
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
        <h1>${title}</h1>
        <form>
            ${formHTML}
        </form>
    </div>
</body>
</html>`;
}

module.exports = router;

