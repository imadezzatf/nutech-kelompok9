pipeline {
    agent any

    options {
        timestamps()
        buildDiscarder(logRotator(numToKeepStr: '15'))
        disableConcurrentBuilds()
        timeout(time: 30, unit: 'MINUTES')
    }

    parameters {
        booleanParam(
            name: 'FORCE_DEPLOY',
            defaultValue: false,
            description: 'Izinkan deploy staging di luar branch develop/main'
        )
        string(
            name: 'APP_VERSION_OVERRIDE',
            defaultValue: '',
            description: 'Kosongkan untuk memakai BUILD_NUMBER'
        )
        booleanParam(
            name: 'SIMULATE_HEALTH_FAIL',
            defaultValue: false,
            description: 'Simulasi kegagalan health check untuk demo rollback'
        )
    }

    environment {
        APP_NAME          = 'nutech-ecommerce'
        APP_IMAGE         = 'nutech-ecommerce'
        APP_VERSION = "${params.APP_VERSION_OVERRIDE ?: env.BUILD_NUMBER ?: '1.0.0'}"
        SONAR_PROJECT_KEY = 'nutech-kelompok9-ecommerce'
        SONAR_HOST_URL    = "${env.SONARQUBE_URL ?: 'http://sonarqube:9000'}"
        STAGING_HEALTH    = "${env.STAGING_HEALTH_URL ?: 'http://host.docker.internal:8085/health'}"
        PROD_HEALTH       = "${env.PROD_HEALTH_URL ?: 'http://host.docker.internal:8080/health'}"
        ARTIFACT_FILE     = "nutech-ecommerce-${env.BUILD_NUMBER ?: 'local'}.tar.gz"
        PREV_PROD_VERSION = '1.0.0'
        PROD_DEPLOY_FAILED = 'false'
    }

    stages {
        stage('Checkout') {
            steps {
                echo '[Stage 1/10] Checking out source code...'
                checkout scm
                sh 'git rev-parse --short HEAD > .git-commit && cat .git-commit'
            }
            post {
                failure {
                    echo '[FAILURE] Checkout stage failed. Verify GitHub repository URL and credentials.'
                }
            }
        }

        stage('Build') {
            steps {
                echo '[Stage 2/10] Installing dependencies, linting, and building artifact...'
                sh '''
                    docker run --rm -v "$PWD":/workspace -w /workspace node:22-alpine sh -c "
                        npm ci --no-audit --no-fund &&
                        npm run lint &&
                        APP_VERSION=${APP_VERSION} npm run build
                    "
                '''
            }
            post {
                failure {
                    echo '[FAILURE] Build stage failed. Inspect syntax errors or npm dependency issues.'
                }
            }
        }

        stage('Unit Test') {
            steps {
                echo '[Stage 3/10] Running Jest unit & integration tests (minimum coverage 70%)...'
                sh '''
                    docker run --rm -v "$PWD":/workspace -w /workspace node:22-alpine sh -c "
                        npm run test:ci
                    "
                '''
            }
            post {
                always {
                    echo 'Coverage summary saved in coverage/lcov.info'
                }
                failure {
                    echo '[FAILURE] Unit Test stage failed or code coverage dropped below 70% threshold.'
                }
            }
        }

        stage('SAST via SonarQube') {
            steps {
                echo '[Stage 4/10] Running SonarQube SAST analysis and checking Quality Gate...'
                withCredentials([string(credentialsId: 'sonarqube-token', variable: 'SONAR_TOKEN')]) {
                    sh '''
                        docker run --rm \
                            --network cicd \
                            -e SONAR_HOST_URL="${SONAR_HOST_URL}" \
                            -e SONAR_TOKEN="${SONAR_TOKEN}" \
                            -v "$PWD":/usr/src \
                            sonarsource/sonar-scanner-cli:latest \
                            -Dsonar.projectKey="${SONAR_PROJECT_KEY}" \
                            -Dsonar.projectVersion="${APP_VERSION}" \
                            -Dsonar.qualitygate.wait=true \
                            -Dsonar.qualitygate.timeout=180
                    '''
                }
            }
            post {
                failure {
                    echo '[FAILURE] SonarQube SAST Quality Gate FAILED (check bugs BLOCKER/CRITICAL, coverage >= 70%, duplication < 15%).'
                }
            }
        }

        stage('Archive Artifact') {
            steps {
                echo '[Stage 5/10] Packaging dist/ artifact and building Docker production image...'
                sh '''
                    tar -czf "${ARTIFACT_FILE}" dist/ package.json package-lock.json
                    docker build --target production --build-arg APP_VERSION="${APP_VERSION}" -t "${APP_IMAGE}:${APP_VERSION}" -t "${APP_IMAGE}:latest" .
                '''
                archiveArtifacts artifacts: "${ARTIFACT_FILE},coverage/coverage-summary.json,coverage/lcov.info,dist/build-meta.json", fingerprint: true
            }
            post {
                failure {
                    echo '[FAILURE] Archive Artifact stage failed while packaging dist/ or building Docker image.'
                }
            }
        }

        stage('Deploy Staging') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'main'
                    expression { return params.FORCE_DEPLOY == true }
                }
            }
            steps {
                echo '[Stage 6/10] Deploying to Staging environment via Ansible...'
                withCredentials([file(credentialsId: 'ansible-vault-pass', variable: 'VAULT_PASS_FILE')]) {
                    sh '''
                        ansible-playbook ansible/deploy.yml \
                            -i ansible/inventory/staging/hosts.yml \
                            --vault-password-file "${VAULT_PASS_FILE}" \
                            -e "app_version=${APP_VERSION}"
                    '''
                }
            }
            post {
                failure {
                    echo '[FAILURE] Deploy Staging stage failed. Review Ansible playbook output.'
                }
            }
        }

        stage('Health Check Staging') {
            when {
                anyOf {
                    branch 'develop'
                    branch 'main'
                    expression { return params.FORCE_DEPLOY == true }
                }
            }
            steps {
                echo '[Stage 7/10] Verifying Staging /health (3 retries, 30s interval)...'
                sh '''
                    SUCCESS=0
                    for i in 1 2 3; do
                        CODE=$(curl -s -o /dev/null -w "%{http_code}" "${STAGING_HEALTH}" || echo "000")
                        echo "Attempt ${i}/3 -> HTTP ${CODE}"
                        if [ "${CODE}" = "200" ]; then
                            SUCCESS=1
                            break
                        fi
                        if [ "${i}" -lt 3 ]; then
                            sleep 30
                        fi
                    done
                    if [ "${SUCCESS}" -ne 1 ]; then
                        echo "Staging health check FAILED after 3 attempts!"
                        exit 1
                    fi
                '''
            }
            post {
                failure {
                    echo '[FAILURE] Staging health check did not return HTTP 200 after 3 retries (30s delay).'
                }
            }
        }

        stage('Production Gate') {
            when {
                branch 'main'
            }
            steps {
                echo '[Stage 8/10] Waiting for manual approval from Dosen / PIC Kelompok...'
                timeout(time: 15, unit: 'MINUTES') {
                    input message: "Approve deploy NuTech E-Commerce v${APP_VERSION} to Production?",
                          ok: 'Approve & Deploy',
                          submitterParameter: 'APPROVED_BY'
                }
            }
            post {
                failure {
                    echo '[FAILURE] Production Gate rejected or timed out.'
                }
            }
        }

        stage('Deploy Production') {
            when {
                branch 'main'
            }
            steps {
                echo '[Stage 9/10] Deploying approved release to Production via Ansible...'
                script {
                    try {
                        withCredentials([file(credentialsId: 'ansible-vault-pass', variable: 'VAULT_PASS_FILE')]) {
                            sh '''
                                if [ -f /tmp/nutech_prod_version ]; then
                                    cat /tmp/nutech_prod_version > .prev_prod_version
                                else
                                    echo "1.0.0" > .prev_prod_version
                                fi
                                ansible-playbook ansible/deploy.yml \
                                    -i ansible/inventory/production/hosts.yml \
                                    --vault-password-file "${VAULT_PASS_FILE}" \
                                    -e "app_version=${APP_VERSION}"
                                echo "${APP_VERSION}" > /tmp/nutech_prod_version
                            '''
                        }
                        env.PREV_PROD_VERSION = sh(script: 'cat .prev_prod_version', returnStdout: true).trim()

                        // Health check /health pertama
                        sh '''
                            SUCCESS=0
                            for i in 1 2 3; do
                                CODE=$(curl -s -o /dev/null -w "%{http_code}" "${PROD_HEALTH}" || echo "000")
                                echo "Prod health attempt ${i}/3 -> HTTP ${CODE}"
                                if [ "${CODE}" = "200" ]; then
                                    SUCCESS=1
                                    break
                                fi
                                if [ "${i}" -lt 3 ]; then
                                    sleep 30
                                fi
                            done
                            if [ "${SUCCESS}" -ne 1 ]; then
                                exit 1
                            fi
                        '''

                        // Smoke test /api/products
                        sh '''
                            PRODUCTS_URL="${PROD_HEALTH%/health}/api/products"
                            echo "Running production smoke test: ${PRODUCTS_URL}"

                            RESPONSE=$(curl -sS -w "\\n%{http_code}" "${PRODUCTS_URL}" || true)
                            HTTP_CODE=$(printf '%s\\n' "$RESPONSE" | tail -n 1)
                            BODY=$(printf '%s\\n' "$RESPONSE" | sed '$d')

                            echo "Products API HTTP status: ${HTTP_CODE}"

                            if [ "${HTTP_CODE}" != "200" ]; then
                                echo "[FAILURE] Products API returned HTTP ${HTTP_CODE}"
                                exit 1
                            fi

                            if ! printf '%s' "$BODY" | grep -q '"items"'; then
                                echo '[FAILURE] Products API response does not contain "items".'
                                exit 1
                            fi

                            echo '[SUCCESS] Products API smoke test passed.'
                        '''

                    } catch (Exception ex) {
                        env.PROD_DEPLOY_FAILED = 'true'
                        echo "Production deploy/health check failed: ${ex.message}"
                    }
                }
            }
            post {
                failure {
                    echo '[FAILURE] Deploy Production stage encountered an error.'
                }
            }
        }

        stage('Rollback') {
            when {
                allOf {
                    branch 'main'
                    expression { return env.PROD_DEPLOY_FAILED == 'true' }
                }
            }
            steps {
                echo "[Stage 10/10] AUTOMATIC ROLLBACK to previous stable version v${env.PREV_PROD_VERSION}..."
                withCredentials([file(credentialsId: 'ansible-vault-pass', variable: 'VAULT_PASS_FILE')]) {
                    sh '''
                        ansible-playbook ansible/deploy.yml \
                            -i ansible/inventory/production/hosts.yml \
                            --vault-password-file "${VAULT_PASS_FILE}" \
                            -e "app_version=${PREV_PROD_VERSION}"
                        echo "Rollback to v${PREV_PROD_VERSION} executed."
                        exit 1
                    '''
                }
            }
            post {
                failure {
                    echo '[FAILURE] Pipeline marked FAILED after automatic rollback to previous production version.'
                }
            }
        }
    }

    post {
        success {
            echo "Pipeline SUCCESS — ${APP_NAME} v${APP_VERSION}"
            script {
                notifyBuild('SUCCESS', "Build #${env.BUILD_NUMBER} (${env.BRANCH_NAME}) berhasil! v${env.APP_VERSION}")
            }
        }
        failure {
            echo "Pipeline FAILED — ${APP_NAME} v${APP_VERSION}"
            script {
                notifyBuild('FAILURE', "Build #${env.BUILD_NUMBER} (${env.BRANCH_NAME}) GAGAL! Cek Jenkins Console Output: ${env.BUILD_URL}")
            }
        }
        always {
            echo "========== PIPELINE SUMMARY =========="
            echo "Result   : ${currentBuild.currentResult}"
            echo "Branch   : ${env.BRANCH_NAME}"
            echo "Duration : ${currentBuild.durationString}"
            echo "======================================"

            sh 'rm -f .git-commit .prev_prod_version || true'
        }
    }
}

def notifyBuild(String status, String message) {
    try {
        withCredentials([string(credentialsId: 'discord-webhook-url', variable: 'WEBHOOK_URL')]) {
            def color = status == 'SUCCESS' ? 3066993 : 15158332
            sh """
                curl -fsS -H "Content-Type: application/json" \
                    -d '{"embeds":[{"title":"NuTech DevSecOps CI/CD - ${status}","description":"${message}","color":${color}}]}' \
                    "${WEBHOOK_URL}" || true
            """
        }
    } catch (Exception _ignored) {
        echo "Notification skipped (configure Jenkins credential 'discord-webhook-url' to enable Discord/Slack alerts)."
    }
}
