require('dotenv').config()
const express = require('express')
const morgan = require('morgan')
const app = express()
const Habit = require('./models/habit')
const HabitLog = require('./models/habitLog')

app.use(express.static('dist'))
app.use(express.json())

morgan.token('habit', (req) => {
  if (req.method === 'POST') {
    const habit = {
      name: req.body.name,
      description: req.body.description
    }

    return `${JSON.stringify(habit)}`
  }
})

app.use(morgan(':method :url :status :res[content-length] - :response-time ms :habit'))

app.get('/api/habits', (request, response, next) => {
  Habit.find({})
    .then(habits => {
      response.json(habits)
    })
    .catch(error => next(error))
})

app.get('/api/habits/:id', (request, response, next) => {
  const id = request.params.id

  Habit.findById(id)
    .then(habit => {
      if (habit) {
        response.json(habit)
      } else {
        response.status(404).end()
      }
    })
    .catch(error => next(error))
})

app.post('/api/habits', (request, response, next) => {
  const body = request.body

  if (!body.name) {
    return response.status(400).json({ error: 'name missing' })
  }

  const habit = new Habit({
    name: body.name,
    description: body.description,
    frequency: body.frequency,
    active: body.active,
    createdAt: body.createdAt,
  })

  habit.save()
    .then(savedHabit => {
      response.json(savedHabit)
    })
    .catch(error => next(error))
})

app.delete('/api/habits/:id', (request, response, next) => {
  const id = request.params.id

  Habit.findByIdAndDelete(id)
    .then(deletedHabit => {
      if (!deletedHabit) {
        return response.status(404).json({ error: 'Habit not found' })
      }

      return HabitLog.deleteMany({ habit: id })
    })
    .then(() => {
      response.status(204).end()
    })
    .catch(error => next(error))
})

app.put('/api/habits/:id', (request, response, next) => {
  const id = request.params.id
  const { name, description, frequency, active } = request.body

  Habit.findById(id)
    .then(habit => {
      if (!habit) {
        return response.status(404).end()
      }

      habit.name = name
      habit.description = description
      habit.frequency = frequency
      habit.active = active

      return habit.save().then(updatedHabit => {
        response.json(updatedHabit)
      })
    })
    .catch(error => next(error))
})

app.get('/api/habitLogs', (request, response, next) => {
  HabitLog.find({})
    .then(habitLogs => {
      response.json(habitLogs)
    })
    .catch(error => next(error))
})

app.post('/api/habitLogs', (request, response, next) => {
  const body = request.body

  const habitLog = new HabitLog({
    habit: body.habit,
    date: body.date,
    completed: body.completed,
  })

  habitLog.save()
    .then(habitLog => {
      response.json(habitLog)
    })
    .catch(error => next(error))
})

const unknownEndpoint = (request, response) => {
  response.status(404).send({ error: 'unknown endpoint' })
}

app.use(unknownEndpoint)

const errorHandler = (error, request, response, next) => {
  console.error(error.message)

  if (error.name === 'CastError') {
    return response.status(400).send({ error: 'malformatted id' })
  } else if (error.name === 'ValidationError') {
    const errors = Object.values(error.errors).map(err => err.message)
    return response.status(400).json({ errors: errors })
  }

  next(error)
}

app.use(errorHandler)

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})