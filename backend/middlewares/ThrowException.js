const { deleteObject } = require('../utils/r2Storage');

const throwException = (e, req, res, files = []) => {
   if (files?.length > 0) {
      files?.map((fileLabel) => {
         const fls = req[fileLabel]
         if (fls) {
           fls?.map((file) => {
            if (file?.filepath) {
               deleteObject(file.filepath)
            }
         })
         }
      })
   }
   if (e?.errors?.length > 0 && e?.errors[0]?.message) {
      return res.json({ error: true, message: e?.errors[0]?.message })
   }
   else if (e?.message) {
      res.send({ error: true, message: e?.message });
   }
   else {
      return res.json({ error: true, message: "Something went wrong" })
   }
}

module.exports = throwException
