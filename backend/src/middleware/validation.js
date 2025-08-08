import Joi from 'joi';

export const validateRequest = (schema) => {
  return (req, res, next) => {
    console.log('Validating request body:', JSON.stringify(req.body, null, 2));
    const { error } = schema.validate(req.body);
    if (error) {
      console.log('Validation error:', error.details.map(detail => detail.message));
      return res.status(400).json({
        success: false,
        error: {
          message: 'Validation Error',
          details: error.details.map(detail => detail.message)
        }
      });
    }
    next();
  };
};

// Common validation schemas
export const schemas = {
  // Student validation
  student: Joi.object({
    nis: Joi.string().pattern(/^\d{7,10}$/).required().messages({
      'string.pattern.base': 'NIS harus berupa 7-10 digit angka',
      'any.required': 'NIS harus diisi'
    }),
    nama: Joi.string().min(2).max(200).required().messages({
      'string.min': 'Nama minimal 2 karakter',
      'string.max': 'Nama maksimal 200 karakter',
      'any.required': 'Nama harus diisi'
    }),
    kelas: Joi.string().required().messages({
      'any.required': 'Kelas harus diisi'
    }),
    tahunAjaran: Joi.string().pattern(/^\d{4}\/\d{4}$/).required().messages({
      'string.pattern.base': 'Format tahun ajaran: YYYY/YYYY',
      'any.required': 'Tahun ajaran harus diisi'
    }),
    tanggal_lahir: Joi.date().allow(null).optional(),
    jenis_kelamin: Joi.string().valid('L', 'P').allow('', null).optional(),
    alamat: Joi.string().max(500).allow('', null).optional(),
    no_telepon: Joi.string().pattern(/^[0-9+\-\s()]*$/).allow('', null).optional(),
    email: Joi.string().email().allow('', null).optional(),
    nama_orang_tua: Joi.string().max(200).allow('', null).optional(),
    pekerjaan_orang_tua: Joi.string().max(100).allow('', null).optional()
  }),

  // Grade validation
  grade: Joi.object({
    siswaId: Joi.number().integer().positive().required().messages({
      'number.base': 'ID siswa harus berupa angka',
      'number.positive': 'ID siswa harus positif',
      'any.required': 'ID siswa harus diisi'
    }),
    mataPelajaran: Joi.string().required().messages({
      'any.required': 'Mata pelajaran harus diisi'
    }),
    semester: Joi.string().valid('1', '2').required().messages({
      'any.only': 'Semester harus 1 atau 2',
      'any.required': 'Semester harus diisi'
    }),
    tahunAjaran: Joi.string().pattern(/^\d{4}\/\d{4}$/).required().messages({
      'string.pattern.base': 'Format tahun ajaran: YYYY/YYYY',
      'any.required': 'Tahun ajaran harus diisi'
    }),
    nilaiAngka: Joi.number().min(0).max(100).required().messages({
      'number.min': 'Nilai minimal 0',
      'number.max': 'Nilai maksimal 100',
      'any.required': 'Nilai harus diisi'
    }),
    jenisNilai: Joi.string().valid('UH', 'UTS', 'UAS', 'Tugas', 'Praktek').optional(),
    keterangan: Joi.string().max(500).allow(null).optional()
  }),

  // Login validation
  login: Joi.object({
    username: Joi.string().required().messages({
      'any.required': 'Username harus diisi'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Password minimal 6 karakter',
      'any.required': 'Password harus diisi'
    })
  }),

  // Create user validation (admin only)
  createUser: Joi.object({
    username: Joi.string().min(3).max(50).required().messages({
      'string.min': 'Username minimal 3 karakter',
      'string.max': 'Username maksimal 50 karakter',
      'any.required': 'Username harus diisi'
    }),
    email: Joi.string().email().required().messages({
      'string.email': 'Format email tidak valid',
      'any.required': 'Email harus diisi'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Password minimal 6 karakter',
      'any.required': 'Password harus diisi'
    }),
    full_name: Joi.string().min(2).max(200).required().messages({
      'string.min': 'Nama lengkap minimal 2 karakter',
      'string.max': 'Nama lengkap maksimal 200 karakter',
      'any.required': 'Nama lengkap harus diisi'
    }),
    role: Joi.string().valid('admin', 'teacher').default('teacher').messages({
      'any.only': 'Role harus admin atau teacher'
    }),
    assigned_class: Joi.string().max(50).allow(null).optional().messages({
      'string.max': 'Kelas yang ditugaskan maksimal 50 karakter'
    })
  }),

  // User validation
  user: Joi.object({
    username: Joi.string().alphanum().min(3).max(50).required().messages({
      'string.alphanum': 'Username hanya boleh huruf dan angka',
      'string.min': 'Username minimal 3 karakter',
      'string.max': 'Username maksimal 50 karakter',
      'any.required': 'Username harus diisi'
    }),
    email: Joi.string().email().required().messages({
      'string.email': 'Format email tidak valid',
      'any.required': 'Email harus diisi'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Password minimal 6 karakter',
      'any.required': 'Password harus diisi'
    }),
    role: Joi.string().valid('admin', 'teacher', 'staff').default('teacher'),
    full_name: Joi.string().min(2).max(200).required().messages({
      'string.min': 'Nama lengkap minimal 2 karakter',
      'string.max': 'Nama lengkap maksimal 200 karakter',
      'any.required': 'Nama lengkap harus diisi'
    })
  }),

  // Class validation
  class: Joi.object({
    name: Joi.string().required().messages({
      'any.required': 'Nama kelas harus diisi'
    }),
    level: Joi.string().valid('X', 'XI', 'XII').required().messages({
      'any.only': 'Level kelas harus X, XI, atau XII',
      'any.required': 'Level kelas harus diisi'
    }),
    major: Joi.string().valid('IPA', 'IPS').optional().allow(null),
    academic_year: Joi.string().pattern(/^\d{4}\/\d{4}$/).required().messages({
      'string.pattern.base': 'Format tahun ajaran: YYYY/YYYY',
      'any.required': 'Tahun ajaran harus diisi'
    }),
    homeroom_teacher: Joi.string().max(200).optional()
  })
};
